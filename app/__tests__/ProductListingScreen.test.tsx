import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ProductListingScreen } from '../src/screens/ProductListingScreen';
import * as bffClient from '../src/api/bffClient';
import { CartView, Product } from '../src/types/domain';
import { RootStackParamList } from '../src/navigation/AppNavigator';

jest.mock('../src/api/bffClient');

// Controllable useCart mock
let mockCart: CartView | null = null;

jest.mock('../src/hooks/useCart', () => ({
  useCart: () => ({
    cartId: mockCart ? 'cart-1' : null,
    cart: mockCart,
    loading: false,
    error: null,
    cartExpired: false,
    addItem: jest.fn(),
    updateItem: jest.fn(),
    removeItem: jest.fn(),
    refreshCart: jest.fn(),
    checkout: jest.fn(),
    resetCart: jest.fn(),
  }),
}));

// Helper: build a CartView that contains a given product with a given quantity
const makeCartWith = (productId: string, quantity: number): CartView => ({
  cartId: 'cart-1',
  items: [
    {
      productId,
      quantity,
      unitPricePence: 160,
      unitPriceFormatted: '£1.60',
      lineTotalPence: 160 * quantity,
      lineTotalFormatted: `£${((160 * quantity) / 100).toFixed(2)}`,
      availableStock: 50,
      productName: 'Test Product',
    },
  ],
  subtotalPence: 160 * quantity,
  subtotalFormatted: `£${((160 * quantity) / 100).toFixed(2)}`,
  appliedDiscounts: [],
  totalPence: 160 * quantity,
  totalFormatted: `£${((160 * quantity) / 100).toFixed(2)}`,
  status: 'active',
});

const mockNavigate = jest.fn();
const mockSetOptions = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
  setOptions: mockSetOptions,
} as unknown as StackNavigationProp<RootStackParamList, 'ProductListing'>;

const MOCK_PRODUCTS: Product[] = [
  {
    id: 'prod-001',
    name: 'Organic Whole Milk 2L',
    description: 'Fresh organic whole milk',
    price: 160,
    priceFormatted: '£1.60',
    stockLevel: 50,
    availableStock: 50,
    category: 'dairy',
    inStock: true,
    applicablePromotions: [],
  },
  {
    id: 'prod-002',
    name: 'Sourdough Bread 800g',
    description: 'Artisan sourdough bread',
    price: 250,
    priceFormatted: '£2.50',
    stockLevel: 30,
    availableStock: 30,
    category: 'bakery',
    inStock: true,
    applicablePromotions: [{ id: 'disc-002', name: 'Coffee & Bread Bundle', description: 'Buy coffee and bread for 15% off' }],
  },
  {
    id: 'prod-003',
    name: 'Free-Range Eggs 12-pack',
    description: 'Fresh free-range eggs',
    price: 300,
    priceFormatted: '£3.00',
    stockLevel: 0,
    availableStock: 0,
    category: 'eggs',
    inStock: false,
    applicablePromotions: [],
  },
];

describe('ProductListingScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCart = null;
  });

  it('shows a loading indicator while fetching', async () => {
    (bffClient.getProducts as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<ProductListingScreen navigation={mockNavigation} />);
    expect(screen.getByTestId('loading-indicator')).toBeTruthy();
  });

  it('renders product names after loading', async () => {
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(screen.getByText('Organic Whole Milk 2L')).toBeTruthy();
      expect(screen.getByText('Sourdough Bread 800g')).toBeTruthy();
      expect(screen.getByText('Free-Range Eggs 12-pack')).toBeTruthy();
    });
  });

  it('renders product prices', async () => {
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(screen.getByText('£1.60')).toBeTruthy();
      expect(screen.getByText('£2.50')).toBeTruthy();
    });
  });

  it('shows In Stock badge for in-stock products', async () => {
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(screen.getByTestId('stock-badge-prod-001')).toBeTruthy();
      expect(screen.getByTestId('stock-badge-prod-001').props.children).toBe('In Stock');
    });
  });

  it('shows Out of Stock badge for out-of-stock products', async () => {
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(screen.getByTestId('stock-badge-prod-003').props.children).toBe('Out of Stock');
    });
  });

  it('navigates to ProductDetail when a product is tapped', async () => {
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(screen.getByTestId('product-item-prod-001')).toBeTruthy();
    });

    fireEvent.press(screen.getByTestId('product-item-prod-001'));
    expect(mockNavigate).toHaveBeenCalledWith('ProductDetail', { productId: 'prod-001' });
  });

  it('shows an error banner when the API fails', async () => {
    (bffClient.getProducts as jest.Mock).mockRejectedValue(new Error('Network error'));
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load products. Please try again.')).toBeTruthy();
    });
  });

  // US2: Persistent Cart Navigation
  it('sets a headerRight option so the cart button is always present', async () => {
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(mockSetOptions).toHaveBeenCalledWith(
        expect.objectContaining({ headerRight: expect.any(Function) }),
      );
    });
  });

  it('headerRight renders a cart button that navigates to Cart on press', async () => {
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => expect(mockSetOptions).toHaveBeenCalled());

    const headerRightFn = mockSetOptions.mock.calls.at(-1)[0].headerRight as () => React.ReactElement;
    const { getByTestId } = render(headerRightFn());
    fireEvent.press(getByTestId('cart-header-button'));
    expect(mockNavigate).toHaveBeenCalledWith('Cart');
  });

  // US3: Discount Visibility — promotion badges on listing
  it('shows a promotion label for products with applicable promotions', async () => {
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => {
      // prod-002 has Coffee & Bread Bundle promotion
      expect(screen.getByTestId('promotion-badge-prod-002')).toBeTruthy();
    });
  });

  it('does not show a promotion label for products with no promotions', async () => {
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
    render(<ProductListingScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(screen.queryByTestId('promotion-badge-prod-001')).toBeNull();
      expect(screen.queryByTestId('promotion-badge-prod-003')).toBeNull();
    });
  });

  // US-005: effectiveInStock — stock badge reflects active cart reservations
  describe('US-005 — Stock badge reflects cart reservations on listing page', () => {
    it('shows Out of Stock when cart reservation exhausts all stock (stockLevel: 5, reserved: 5)', async () => {
      const products: Product[] = [
        { ...MOCK_PRODUCTS[0], id: 'prod-002', stockLevel: 5, availableStock: 5, inStock: true },
      ];
      (bffClient.getProducts as jest.Mock).mockResolvedValue(products);
      mockCart = makeCartWith('prod-002', 5);

      render(<ProductListingScreen navigation={mockNavigation} />);

      await waitFor(() => {
        expect(screen.getByTestId('stock-badge-prod-002').props.children).toBe('Out of Stock');
      });
    });

    it('shows In Stock when cart reservation is partial (stockLevel: 50, reserved: 3)', async () => {
      const products: Product[] = [
        { ...MOCK_PRODUCTS[0], id: 'prod-001', stockLevel: 50, availableStock: 50, inStock: true },
      ];
      (bffClient.getProducts as jest.Mock).mockResolvedValue(products);
      mockCart = makeCartWith('prod-001', 3);

      render(<ProductListingScreen navigation={mockNavigation} />);

      await waitFor(() => {
        expect(screen.getByTestId('stock-badge-prod-001').props.children).toBe('In Stock');
      });
    });

    it('reverts to In Stock when cart is empty (stockLevel > 0, no reservation)', async () => {
      const products: Product[] = [
        { ...MOCK_PRODUCTS[0], id: 'prod-002', stockLevel: 5, availableStock: 5, inStock: true },
      ];
      (bffClient.getProducts as jest.Mock).mockResolvedValue(products);
      mockCart = null; // cart reset — no items

      render(<ProductListingScreen navigation={mockNavigation} />);

      await waitFor(() => {
        expect(screen.getByTestId('stock-badge-prod-002').props.children).toBe('In Stock');
      });
    });

    it('does not change stock badge for products not in cart', async () => {
      const products: Product[] = [
        { ...MOCK_PRODUCTS[0], id: 'prod-001', stockLevel: 50, availableStock: 50, inStock: true },
        { ...MOCK_PRODUCTS[1], id: 'prod-003', stockLevel: 30, availableStock: 30, inStock: true },
      ];
      (bffClient.getProducts as jest.Mock).mockResolvedValue(products);
      mockCart = makeCartWith('prod-001', 3); // only prod-001 in cart

      render(<ProductListingScreen navigation={mockNavigation} />);

      await waitFor(() => {
        // prod-003 not in cart: stockLevel=30, cartItemQty=0 → effectiveInStock=true
        expect(screen.getByTestId('stock-badge-prod-003').props.children).toBe('In Stock');
      });
    });
  });
});
