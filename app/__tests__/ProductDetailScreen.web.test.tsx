import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { ProductDetailScreen } from '../src/screens/ProductDetailScreen';
import * as bffClient from '../src/api/bffClient';
import { Product } from '../src/types/domain';
import { RootStackParamList } from '../src/navigation/AppNavigator';

jest.mock('../src/api/bffClient');
jest.mock('../src/hooks/useCart', () => ({
  useCart: () => ({
    addItem: jest.fn(),
    loading: false,
    error: null,
    cartId: null,
    cart: null,
    cartExpired: false,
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
} as unknown as StackNavigationProp<RootStackParamList, 'ProductDetail'>;

const mockRoute = {
  params: { productId: 'prod-001' },
} as unknown as RouteProp<RootStackParamList, 'ProductDetail'>;

const MOCK_PRODUCT: Product = {
  id: 'prod-001',
  name: 'Organic Whole Milk 2L',
  description: 'Fresh organic whole milk from local farms',
  price: 160,
  priceFormatted: '£1.60',
  stockLevel: 50,
  availableStock: 50,
  category: 'dairy',
  inStock: true,
  applicablePromotions: [],
};

describe('ProductDetailScreen (web layout)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (bffClient.getProductById as jest.Mock).mockResolvedValue(MOCK_PRODUCT);
  });

  it('renders product name, price, description and stock count', async () => {
    render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
    await waitFor(() => {
      expect(screen.getByText('Organic Whole Milk 2L')).toBeTruthy();
      expect(screen.getByText('£1.60')).toBeTruthy();
      expect(screen.getByText('Fresh organic whole milk from local farms')).toBeTruthy();
      expect(screen.getByText('50 in stock')).toBeTruthy();
    });
  });

  it('has a desktop-constrained root container (maxWidth: 960)', async () => {
    render(<ProductDetailScreen navigation={mockNavigation} route={mockRoute} />);
    await waitFor(() => {
      expect(screen.getByTestId('product-detail-root')).toBeTruthy();
    });
    const root = screen.getByTestId('product-detail-root');
    const flatStyle = Array.isArray(root.props.style)
      ? Object.assign({}, ...root.props.style)
      : root.props.style;
    expect(flatStyle.maxWidth).toBe(960);
  });
});
