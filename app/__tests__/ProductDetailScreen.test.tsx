import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { ProductDetailScreen } from '../src/screens/ProductDetailScreen';
import * as bffClient from '../src/api/bffClient';
import { CartView, Product } from '../src/types/domain';
import { RootStackParamList } from '../src/navigation/AppNavigator';

jest.mock('../src/api/bffClient');

const mockNavigate = jest.fn();
const mockSetOptions = jest.fn();

// Controllable useCart mock
let mockCart: CartView | null = null;
const mockAddItem = jest.fn();

jest.mock('../src/hooks/useCart', () => ({
  useCart: () => ({
    cartId: mockCart ? 'cart-1' : null,
    cart: mockCart,
    loading: false,
    error: null,
    cartExpired: false,
    addItem: mockAddItem,
    updateItem: jest.fn(),
    removeItem: jest.fn(),
    refreshCart: jest.fn(),
    checkout: jest.fn(),
    resetCart: jest.fn(),
  }),
}));

const mockNavigation = {
  navigate: mockNavigate,
  setOptions: mockSetOptions,
} as unknown as StackNavigationProp<RootStackParamList, 'ProductDetail'>;

const mockRoute = {
  params: { productId: 'prod-006' },
} as unknown as RouteProp<RootStackParamList, 'ProductDetail'>;

const MOCK_PRODUCT_IN_STOCK: Product = {
  id: 'prod-006',
  name: 'Dark Chocolate Bar 100g',
  description: 'Rich dark chocolate',
  price: 200,
  priceFormatted: '£2.00',
  stockLevel: 40,
  availableStock: 40,
  category: 'confectionery',
  inStock: true,
  applicablePromotions: [],
};

// Helper: build a CartView that contains a given product with a given quantity
const makeCartWith = (productId: string, quantity: number): CartView => ({
  cartId: 'cart-1',
  items: [
    {
      productId,
      quantity,
      unitPricePence: 200,
      unitPriceFormatted: '£2.00',
      lineTotalPence: 200 * quantity,
      lineTotalFormatted: `£${((200 * quantity) / 100).toFixed(2)}`,
      availableStock: 10,
      productName: 'Dark Chocolate Bar 100g',
    },
  ],
  subtotalPence: 200 * quantity,
  subtotalFormatted: `£${((200 * quantity) / 100).toFixed(2)}`,
  appliedDiscounts: [],
  totalPence: 200 * quantity,
  totalFormatted: `£${((200 * quantity) / 100).toFixed(2)}`,
  status: 'active',
});

const MOCK_PRODUCT_OUT_OF_STOCK: Product = {
  ...MOCK_PRODUCT_IN_STOCK,
  stockLevel: 0,
  availableStock: 0,
  inStock: false,
};

const MOCK_PRODUCT_WITH_PROMO: Product = {
  ...MOCK_PRODUCT_IN_STOCK,
  applicablePromotions: [
    { id: 'disc-004', name: '3-for-2 Chocolate', description: 'Buy 2, get 1 free' },
  ],
};

const MOCK_PRODUCT_MULTI_PROMO: Product = {
  ...MOCK_PRODUCT_IN_STOCK,
  applicablePromotions: [
    { id: 'disc-002', name: 'Coffee & Bread Bundle', description: 'Buy coffee and bread for 15% off' },
    { id: 'disc-004', name: '3-for-2 Chocolate', description: 'Buy 2, get 1 free' },
  ],
};

describe('ProductDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCart = null;
    (bffClient.getProductById as jest.Mock).mockResolvedValue(MOCK_PRODUCT_IN_STOCK);
  });

  // US1: Quantity Selector
  describe('US1 — Quantity Selector', () => {
    it('renders a quantity stepper with default value of 1', async () => {
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => {
        expect(screen.getByTestId('quantity-display')).toBeTruthy();
        expect(screen.getByTestId('quantity-display').props.children).toBe(1);
      });
    });

    it('increments quantity when "+" is pressed', async () => {
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(screen.getByTestId('quantity-display')).toBeTruthy());

      fireEvent.press(screen.getByTestId('quantity-increment'));
      expect(screen.getByTestId('quantity-display').props.children).toBe(2);
    });

    it('decrements quantity when "−" is pressed', async () => {
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(screen.getByTestId('quantity-display')).toBeTruthy());

      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-decrement'));
      expect(screen.getByTestId('quantity-display').props.children).toBe(2);
    });

    it('does not decrement below 1', async () => {
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(screen.getByTestId('quantity-display')).toBeTruthy());

      fireEvent.press(screen.getByTestId('quantity-decrement'));
      expect(screen.getByTestId('quantity-display').props.children).toBe(1);
    });

    it('does not increment above effectiveAvailableStock', async () => {
      const limitedStock: Product = { ...MOCK_PRODUCT_IN_STOCK, stockLevel: 2, availableStock: 2 };
      (bffClient.getProductById as jest.Mock).mockResolvedValue(limitedStock);
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(screen.getByTestId('quantity-display')).toBeTruthy());

      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment')); // should stop at 2
      expect(screen.getByTestId('quantity-display').props.children).toBe(2);
    });

    it('calls addItem with the selected quantity (not hardcoded 1)', async () => {
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(screen.getByTestId('quantity-display')).toBeTruthy());

      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('add-to-cart-button'));

      await waitFor(() => {
        expect(mockAddItem).toHaveBeenCalledWith('prod-006', 3);
      });
    });

    it('disables quantity stepper and Add to Cart button when out of stock', async () => {
      (bffClient.getProductById as jest.Mock).mockResolvedValue(MOCK_PRODUCT_OUT_OF_STOCK);
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(screen.getByTestId('quantity-display')).toBeTruthy());

      expect(screen.getByTestId('quantity-increment').props.accessibilityState?.disabled).toBe(true);
      expect(screen.getByTestId('quantity-decrement').props.accessibilityState?.disabled).toBe(true);
      expect(screen.getByTestId('add-to-cart-button').props.accessibilityState?.disabled).toBe(true);
    });
  });

  // US2: Persistent Cart Navigation
  describe('US2 — Persistent Cart Navigation header button', () => {
    it('sets a headerRight option on mount', async () => {
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => {
        expect(mockSetOptions).toHaveBeenCalledWith(
          expect.objectContaining({ headerRight: expect.any(Function) }),
        );
      });
    });

    it('headerRight cart button navigates to Cart on press', async () => {
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(mockSetOptions).toHaveBeenCalled());

      const headerRightFn = mockSetOptions.mock.calls.at(-1)[0].headerRight as () => React.ReactElement;
      const { getByTestId } = render(headerRightFn());
      fireEvent.press(getByTestId('cart-header-button'));
      expect(mockNavigate).toHaveBeenCalledWith('Cart');
    });

    it('badge shows total unit count from cart', async () => {
      mockCart = {
        cartId: 'cart-1',
        items: [
          { productId: 'prod-001', quantity: 3, unitPricePence: 160, unitPriceFormatted: '£1.60', lineTotalPence: 480, lineTotalFormatted: '£4.80', availableStock: 50, productName: 'Milk' },
          { productId: 'prod-002', quantity: 1, unitPricePence: 250, unitPriceFormatted: '£2.50', lineTotalPence: 250, lineTotalFormatted: '£2.50', availableStock: 30, productName: 'Bread' },
        ],
        subtotalPence: 730,
        subtotalFormatted: '£7.30',
        appliedDiscounts: [],
        totalPence: 730,
        totalFormatted: '£7.30',
        status: 'active',
      };

      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(mockSetOptions).toHaveBeenCalled());

      const headerRightFn = mockSetOptions.mock.calls.at(-1)[0].headerRight as () => React.ReactElement;
      const { getByTestId } = render(headerRightFn());
      expect(getByTestId('cart-badge-count').props.children).toBe(4); // 3 + 1
    });
  });

  // US3: Discount Visibility
  describe('US3 — Promotions section on Product Detail', () => {
    it('shows promotions section with name and description for products with promotions', async () => {
      (bffClient.getProductById as jest.Mock).mockResolvedValue(MOCK_PRODUCT_WITH_PROMO);
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);

      await waitFor(() => {
        expect(screen.getByTestId('promotions-section')).toBeTruthy();
        expect(screen.getByText('3-for-2 Chocolate')).toBeTruthy();
        expect(screen.getByText('Buy 2, get 1 free')).toBeTruthy();
      });
    });

    it('shows all promotions when product has multiple', async () => {
      (bffClient.getProductById as jest.Mock).mockResolvedValue(MOCK_PRODUCT_MULTI_PROMO);
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);

      await waitFor(() => {
        expect(screen.getByText('Coffee & Bread Bundle')).toBeTruthy();
        expect(screen.getByText('3-for-2 Chocolate')).toBeTruthy();
      });
    });

    it('does not show promotions section for products with no promotions', async () => {
      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);

      await waitFor(() => {
        expect(screen.queryByTestId('promotions-section')).toBeNull();
      });
    });
  });

  // US-cart-sync: Available Stock Display (004 feature)
  describe('US-cart-sync — Available stock derived from stockLevel minus cart reservation', () => {
    it('shows reduced stock count based on stockLevel minus cart reservation', async () => {
      // Product: stockLevel=10, availableStock=10 (BFF-computed before this cart)
      // Cart: 3 units of this product reserved → effectiveAvailableStock = 7
      const product: Product = { ...MOCK_PRODUCT_IN_STOCK, stockLevel: 10, availableStock: 10 };
      (bffClient.getProductById as jest.Mock).mockResolvedValue(product);
      mockCart = makeCartWith('prod-006', 3);

      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);

      await waitFor(() => {
        expect(screen.getByText('7 in stock')).toBeTruthy();
      });
    });

    it('shows Out of Stock when cart reservation equals stockLevel', async () => {
      const product: Product = { ...MOCK_PRODUCT_IN_STOCK, stockLevel: 3, availableStock: 3 };
      (bffClient.getProductById as jest.Mock).mockResolvedValue(product);
      mockCart = makeCartWith('prod-006', 3); // 3 reserved = effectiveAvailableStock 0

      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);

      await waitFor(() => {
        expect(screen.getByText('Out of stock')).toBeTruthy();
      });
    });

    it('disables Add to Cart when effectiveAvailableStock is 0', async () => {
      const product: Product = { ...MOCK_PRODUCT_IN_STOCK, stockLevel: 3, availableStock: 3 };
      (bffClient.getProductById as jest.Mock).mockResolvedValue(product);
      mockCart = makeCartWith('prod-006', 3);

      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);

      await waitFor(() => {
        expect(screen.getByTestId('add-to-cart-button').props.accessibilityState?.disabled).toBe(true);
      });
    });

    it('shows full stockLevel when cart has no reservation for this product', async () => {
      const product: Product = { ...MOCK_PRODUCT_IN_STOCK, stockLevel: 10, availableStock: 10 };
      (bffClient.getProductById as jest.Mock).mockResolvedValue(product);
      mockCart = makeCartWith('prod-001', 5); // different product in cart

      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);

      await waitFor(() => {
        expect(screen.getByText('10 in stock')).toBeTruthy();
      });
    });
  });

  // US-cart-sync: Stepper Bound (004 feature)
  describe('US-cart-sync — Stepper respects effectiveAvailableStock', () => {
    it('stepper increment stops at effectiveAvailableStock, not product.availableStock', async () => {
      // Product: stockLevel=10, availableStock=10 (stale from BFF)
      // Cart: 7 reserved → effectiveAvailableStock=3
      const product: Product = { ...MOCK_PRODUCT_IN_STOCK, stockLevel: 10, availableStock: 10 };
      (bffClient.getProductById as jest.Mock).mockResolvedValue(product);
      mockCart = makeCartWith('prod-006', 7);

      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(screen.getByTestId('quantity-display')).toBeTruthy());

      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment')); // 4th press should not go to 4
      expect(screen.getByTestId('quantity-display').props.children).toBe(3);
    });

    it('stepper increment button is disabled at effectiveAvailableStock limit', async () => {
      const product: Product = { ...MOCK_PRODUCT_IN_STOCK, stockLevel: 10, availableStock: 10 };
      (bffClient.getProductById as jest.Mock).mockResolvedValue(product);
      mockCart = makeCartWith('prod-006', 7); // effectiveAvailableStock=3

      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(screen.getByTestId('quantity-display')).toBeTruthy());

      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment')); // now at 3

      expect(screen.getByTestId('quantity-increment').props.accessibilityState?.disabled).toBe(true);
    });

    it('no regression: stepper max is stockLevel when cart has no reservation for this product', async () => {
      const product: Product = { ...MOCK_PRODUCT_IN_STOCK, stockLevel: 3, availableStock: 3 };
      (bffClient.getProductById as jest.Mock).mockResolvedValue(product);
      // Cart has a different product — no reservation for prod-006
      mockCart = makeCartWith('prod-001', 2);

      render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
      await waitFor(() => expect(screen.getByTestId('quantity-display')).toBeTruthy());

      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment'));
      fireEvent.press(screen.getByTestId('quantity-increment')); // should stop at 3
      expect(screen.getByTestId('quantity-display').props.children).toBe(3);
    });
  });
});
