import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { CartScreen } from '../src/screens/CartScreen';
import { CartView } from '../src/types/domain';
import { useCart } from '../src/hooks/useCart';
import { RootStackParamList } from '../src/navigation/AppNavigator';

jest.mock('../src/hooks/useCart');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: jest.fn((cb) => cb()),
}));

const mockNavigate = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
} as unknown as StackNavigationProp<RootStackParamList, 'Cart'>;

const MOCK_CART: CartView = {
  cartId: 'cart-001',
  items: [
    {
      productId: 'prod-001',
      productName: 'Organic Whole Milk 2L',
      quantity: 2,
      unitPricePence: 160,
      unitPriceFormatted: '£1.60',
      lineTotalPence: 320,
      lineTotalFormatted: '£3.20',
      availableStock: 50,
    },
    {
      productId: 'prod-002',
      productName: 'Sourdough Bread 800g',
      quantity: 1,
      unitPricePence: 250,
      unitPriceFormatted: '£2.50',
      lineTotalPence: 250,
      lineTotalFormatted: '£2.50',
      availableStock: 30,
    },
  ],
  subtotalPence: 570,
  subtotalFormatted: '£5.70',
  appliedDiscounts: [],
  totalPence: 570,
  totalFormatted: '£5.70',
  status: 'active',
};

const MOCK_CART_WITH_DISCOUNT: CartView = {
  ...MOCK_CART,
  appliedDiscounts: [
    {
      discountId: 'disc-001',
      discountName: 'Summer Sale',
      savingPence: 57,
      savingFormatted: '£0.57',
    },
  ],
  totalPence: 513,
  totalFormatted: '£5.13',
};

function makeCartHook(cart: CartView | null, overrides = {}) {
  return {
    cartId: cart?.cartId ?? null,
    cart,
    loading: false,
    error: null,
    cartExpired: false,
    addItem: jest.fn(),
    updateItem: jest.fn(),
    removeItem: jest.fn().mockResolvedValue(undefined),
    refreshCart: jest.fn().mockResolvedValue(undefined),
    checkout: jest.fn(),
    resetCart: jest.fn(),
    ...overrides,
  };
}

describe('CartScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows empty cart message when no items', () => {
    (useCart as jest.Mock).mockReturnValue(makeCartHook({ ...MOCK_CART, items: [] }));
    render(<CartScreen navigation={mockNavigation} />);
    expect(screen.getByTestId('empty-cart-message')).toBeTruthy();
  });

  it('renders cart items', () => {
    (useCart as jest.Mock).mockReturnValue(makeCartHook(MOCK_CART));
    render(<CartScreen navigation={mockNavigation} />);
    expect(screen.getByTestId('cart-item-prod-001')).toBeTruthy();
    expect(screen.getByText('Organic Whole Milk 2L')).toBeTruthy();
    expect(screen.getByText('Sourdough Bread 800g')).toBeTruthy();
  });

  it('shows the cart total', () => {
    (useCart as jest.Mock).mockReturnValue(makeCartHook(MOCK_CART));
    render(<CartScreen navigation={mockNavigation} />);
    // £5.70 appears as both subtotal and total
    expect(screen.getAllByText('£5.70').length).toBeGreaterThan(0);
  });

  it('shows applied discounts when present', () => {
    (useCart as jest.Mock).mockReturnValue(makeCartHook(MOCK_CART_WITH_DISCOUNT));
    render(<CartScreen navigation={mockNavigation} />);
    expect(screen.getByText('Summer Sale')).toBeTruthy();
    expect(screen.getByText('-£0.57')).toBeTruthy();
  });

  it('navigates to checkout when proceed button is pressed', () => {
    (useCart as jest.Mock).mockReturnValue(makeCartHook(MOCK_CART));
    render(<CartScreen navigation={mockNavigation} />);
    fireEvent.press(screen.getByTestId('checkout-button'));
    expect(mockNavigate).toHaveBeenCalledWith('Checkout');
  });

  it('shows remove button for each cart item', () => {
    (useCart as jest.Mock).mockReturnValue(makeCartHook(MOCK_CART));
    render(<CartScreen navigation={mockNavigation} />);
    expect(screen.getByTestId('remove-item-prod-001')).toBeTruthy();
    expect(screen.getByTestId('remove-item-prod-002')).toBeTruthy();
  });

  it('calls removeItem when remove button is pressed', () => {
    const removeItem = jest.fn().mockResolvedValue(undefined);
    (useCart as jest.Mock).mockReturnValue(makeCartHook(MOCK_CART, { removeItem }));
    render(<CartScreen navigation={mockNavigation} />);
    fireEvent.press(screen.getByTestId('remove-item-prod-001'));
    expect(removeItem).toHaveBeenCalledWith('prod-001');
  });
});
