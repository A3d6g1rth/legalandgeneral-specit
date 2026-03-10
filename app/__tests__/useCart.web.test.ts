import { renderHook, act, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { useCart } from '../src/hooks/useCart';
import * as bffClient from '../src/api/bffClient';
import * as cartStorage from '../src/storage/cartStorage';
import { CartView } from '../src/types/domain';

jest.mock('../src/api/bffClient');
jest.mock('../src/storage/cartStorage');

const mockedStorage = cartStorage as jest.Mocked<typeof cartStorage>;
const mockedBff = bffClient as jest.Mocked<typeof bffClient>;
// Use the real BffError so that status/instanceof checks work correctly
const { BffError: RealBffError } = jest.requireActual<typeof bffClient>('../src/api/bffClient');

function setPlatform(os: 'web' | 'ios') {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

const MOCK_CART: CartView = {
  cartId: 'cart-restored-001',
  items: [],
  subtotalPence: 0,
  subtotalFormatted: '£0.00',
  appliedDiscounts: [],
  totalPence: 0,
  totalFormatted: '£0.00',
  status: 'active',
};

describe('useCart (web session restore)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPlatform('web');
  });

  afterEach(() => {
    setPlatform('ios');
  });

  it('restores cart from sessionStorage on mount if cartId is stored', async () => {
    mockedStorage.loadCartId.mockReturnValue('cart-restored-001');
    mockedBff.getCart.mockResolvedValue(MOCK_CART);

    const { result } = renderHook(() => useCart());

    await waitFor(() => {
      expect(result.current.cartId).toBe('cart-restored-001');
      expect(result.current.cart).toEqual(MOCK_CART);
    });

    expect(mockedBff.getCart).toHaveBeenCalledWith('cart-restored-001');
  });

  it('sets cartExpired and clears storage when BFF returns 410 on restore', async () => {
    mockedStorage.loadCartId.mockReturnValue('cart-expired-001');
    mockedBff.getCart.mockRejectedValue(
      new RealBffError(410, { message: 'Cart expired' }),
    );

    const { result } = renderHook(() => useCart());

    await waitFor(() => {
      expect(result.current.cartExpired).toBe(true);
      expect(result.current.cartId).toBeNull();
    });

    expect(mockedStorage.clearCartId).toHaveBeenCalled();
  });

  it('does not attempt restore when no cartId is stored', async () => {
    mockedStorage.loadCartId.mockReturnValue(null);

    renderHook(() => useCart());

    await act(async () => {});

    expect(mockedBff.getCart).not.toHaveBeenCalled();
  });

  it('saves cartId to storage after creating a new Cart', async () => {
    mockedStorage.loadCartId.mockReturnValue(null);
    mockedBff.createCart.mockResolvedValue({ ...MOCK_CART, cartId: 'cart-new-001' });
    mockedBff.addCartItem.mockResolvedValue({ ...MOCK_CART, cartId: 'cart-new-001' });

    const { result } = renderHook(() => useCart());

    await act(async () => {
      await result.current.addItem('prod-001', 1);
    });

    expect(mockedStorage.saveCartId).toHaveBeenCalledWith('cart-new-001');
  });

  it('clears storage on resetCart', async () => {
    mockedStorage.loadCartId.mockReturnValue(null);

    const { result } = renderHook(() => useCart());

    act(() => {
      result.current.resetCart();
    });

    expect(mockedStorage.clearCartId).toHaveBeenCalled();
  });

  it('clears storage on successful checkout', async () => {
    mockedStorage.loadCartId.mockReturnValue('cart-to-checkout');
    mockedBff.getCart.mockResolvedValue({ ...MOCK_CART, cartId: 'cart-to-checkout' });
    mockedBff.checkout.mockResolvedValue({ result: 'SUCCESS', order: undefined } as bffClient.CheckoutResult);

    const { result } = renderHook(() => useCart());

    // Wait for session restore
    await waitFor(() => {
      expect(result.current.cartId).toBe('cart-to-checkout');
    });

    await act(async () => {
      await result.current.checkout();
    });

    expect(mockedStorage.clearCartId).toHaveBeenCalled();
  });
});
