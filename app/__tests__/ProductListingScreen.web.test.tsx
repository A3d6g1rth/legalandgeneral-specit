import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ProductListingScreen } from '../src/screens/ProductListingScreen';
import * as bffClient from '../src/api/bffClient';
import { Product } from '../src/types/domain';
import { RootStackParamList } from '../src/navigation/AppNavigator';

jest.mock('../src/api/bffClient');
jest.mock('../src/hooks/useCart', () => ({
  useCart: () => ({
    cartId: null,
    cart: null,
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

const mockNavigation = {
  navigate: jest.fn(),
  setOptions: jest.fn(),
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
];

describe('ProductListingScreen (web layout)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
  });

  it('renders products with name, price and stock status', async () => {
    render(<ProductListingScreen navigation={mockNavigation} />);
    await waitFor(() => {
      expect(screen.getByText('Organic Whole Milk 2L')).toBeTruthy();
      expect(screen.getByText('£1.60')).toBeTruthy();
      expect(screen.getByTestId('stock-badge-prod-001').props.children).toBe('In Stock');
    });
  });

  it('has a desktop-constrained root container (maxWidth: 960)', async () => {
    render(<ProductListingScreen navigation={mockNavigation} />);
    await waitFor(() => {
      expect(screen.getByTestId('product-listing-root')).toBeTruthy();
    });
    const root = screen.getByTestId('product-listing-root');
    const flatStyle = Array.isArray(root.props.style)
      ? Object.assign({}, ...root.props.style)
      : root.props.style;
    expect(flatStyle.maxWidth).toBe(960);
  });
});
