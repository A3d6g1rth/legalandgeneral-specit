import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { CheckoutScreen } from '../src/screens/CheckoutScreen';
import { CartView, OrderSummary } from '../src/types/domain';
import { RootStackParamList } from '../src/navigation/AppNavigator';

const mockNavigate = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
} as unknown as StackNavigationProp<RootStackParamList, 'Checkout'>;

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
  ],
  subtotalPence: 320,
  subtotalFormatted: '£3.20',
  appliedDiscounts: [],
  totalPence: 320,
  totalFormatted: '£3.20',
  status: 'active',
};

const MOCK_ORDER: OrderSummary = {
  orderId: 'ord-12345',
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
    },
  ],
  subtotalPence: 320,
  subtotalFormatted: '£3.20',
  appliedDiscounts: [
    {
      discountId: 'disc-001',
      discountName: 'Summer Sale',
      savingPence: 32,
      savingFormatted: '£0.32',
    },
  ],
  totalSavingsPence: 32,
  totalSavingsFormatted: '£0.32',
  totalPence: 288,
  totalFormatted: '£2.88',
  checkedOutAt: '2026-03-08T14:30:00.000Z',
};

function makeUseCartMock(overrides = {}) {
  return {
    cartId: 'cart-001',
    cart: MOCK_CART,
    loading: false,
    error: null,
    cartExpired: false,
    addItem: jest.fn(),
    updateItem: jest.fn(),
    removeItem: jest.fn(),
    refreshCart: jest.fn(),
    checkout: jest.fn().mockResolvedValue({ result: 'SUCCESS', order: MOCK_ORDER }),
    resetCart: jest.fn(),
    ...overrides,
  };
}

jest.mock('../src/hooks/useCart', () => ({
  useCart: jest.fn(),
}));

import { useCart } from '../src/hooks/useCart';

describe('CheckoutScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the confirm checkout button in pre-checkout state', () => {
    (useCart as jest.Mock).mockReturnValue(makeUseCartMock());
    render(<CheckoutScreen navigation={mockNavigation} />);
    expect(screen.getByTestId('confirm-checkout-button')).toBeTruthy();
  });

  it('shows cart items in pre-checkout summary', () => {
    (useCart as jest.Mock).mockReturnValue(makeUseCartMock());
    render(<CheckoutScreen navigation={mockNavigation} />);
    expect(screen.getByText('Organic Whole Milk 2L × 2')).toBeTruthy();
  });

  it('shows OrderSummary after successful checkout', async () => {
    (useCart as jest.Mock).mockReturnValue(makeUseCartMock());
    render(<CheckoutScreen navigation={mockNavigation} />);

    fireEvent.press(screen.getByTestId('confirm-checkout-button'));

    await waitFor(() => {
      expect(screen.getByTestId('order-summary')).toBeTruthy();
      expect(screen.getByText('Thank you for your order!')).toBeTruthy();
    });
  });

  it('shows the total amount in the order summary', async () => {
    (useCart as jest.Mock).mockReturnValue(makeUseCartMock());
    render(<CheckoutScreen navigation={mockNavigation} />);

    fireEvent.press(screen.getByTestId('confirm-checkout-button'));

    await waitFor(() => {
      expect(screen.getByTestId('order-total')).toBeTruthy();
      expect(screen.getByTestId('order-total').props.children).toBe('£2.88');
    });
  });

  it('shows applied discount names in the order summary', async () => {
    (useCart as jest.Mock).mockReturnValue(makeUseCartMock());
    render(<CheckoutScreen navigation={mockNavigation} />);

    fireEvent.press(screen.getByTestId('confirm-checkout-button'));

    await waitFor(() => {
      expect(screen.getByTestId('discount-disc-001')).toBeTruthy();
      expect(screen.getByText('Summer Sale')).toBeTruthy();
    });
  });

  it('shows insufficient items when checkout fails with INSUFFICIENT_STOCK', async () => {
    const failureCheckout = jest.fn().mockResolvedValue({
      result: 'FAILURE',
      reason: 'INSUFFICIENT_STOCK',
      message: 'Checkout failed: some items are no longer available.',
      insufficientItems: [
        {
          productId: 'prod-001',
          productName: 'Organic Whole Milk 2L',
          requestedQuantity: 2,
          availableQuantity: 1,
        },
      ],
    });

    (useCart as jest.Mock).mockReturnValue(makeUseCartMock({ checkout: failureCheckout }));
    render(<CheckoutScreen navigation={mockNavigation} />);

    fireEvent.press(screen.getByTestId('confirm-checkout-button'));

    await waitFor(() => {
      expect(screen.getByText('Checkout Failed')).toBeTruthy();
      expect(screen.getByTestId('insufficient-prod-001')).toBeTruthy();
    });
  });

  it('shows Start New Cart button on failure', async () => {
    const failureCheckout = jest.fn().mockResolvedValue({
      result: 'FAILURE',
      reason: 'INSUFFICIENT_STOCK',
      message: 'Checkout failed.',
      insufficientItems: [
        {
          productId: 'prod-001',
          productName: 'Organic Whole Milk 2L',
          requestedQuantity: 5,
          availableQuantity: 2,
        },
      ],
    });

    (useCart as jest.Mock).mockReturnValue(makeUseCartMock({ checkout: failureCheckout }));
    render(<CheckoutScreen navigation={mockNavigation} />);

    fireEvent.press(screen.getByTestId('confirm-checkout-button'));

    await waitFor(() => {
      expect(screen.getByText('Start New Cart')).toBeTruthy();
    });
  });

  it('shows cart expired message when cartExpired is true', () => {
    (useCart as jest.Mock).mockReturnValue(makeUseCartMock({ cartExpired: true }));
    render(<CheckoutScreen navigation={mockNavigation} />);
    expect(screen.getByText('Cart Expired')).toBeTruthy();
  });
});
