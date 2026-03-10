import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { AppNavigator } from '../src/navigation/AppNavigator';
import * as bffClient from '../src/api/bffClient';
import { Product } from '../src/types/domain';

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
// jest-expo + react-native-gesture-handler require the mock setup below
jest.mock('react-native-gesture-handler', () => {
  const RN = jest.requireActual('react-native');
  return {
    Swipeable: RN.View,
    DrawerLayout: RN.View,
    State: {},
    ScrollView: RN.ScrollView,
    Slider: RN.View,
    Switch: RN.Switch,
    TextInput: RN.TextInput,
    ToolbarAndroid: RN.View,
    ViewPagerAndroid: RN.View,
    DrawerLayoutAndroid: RN.View,
    WebView: RN.View,
    NativeViewGestureHandler: RN.View,
    TapGestureHandler: RN.View,
    FlingGestureHandler: RN.View,
    ForceTouchGestureHandler: RN.View,
    LongPressGestureHandler: RN.View,
    PanGestureHandler: RN.View,
    PinchGestureHandler: RN.View,
    RotationGestureHandler: RN.View,
    RawButton: RN.View,
    BaseButton: RN.View,
    RectButton: RN.View,
    BorderlessButton: RN.View,
    FlatList: RN.FlatList,
    gestureHandlerRootHOC: (Component: React.ComponentType) => Component,
    GestureHandlerRootView: RN.View,
    Directions: {},
  };
});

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

describe('AppNavigator (web)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (bffClient.getProducts as jest.Mock).mockResolvedValue(MOCK_PRODUCTS);
  });

  it('renders the ProductListing screen as the initial route', async () => {
    render(<AppNavigator />);
    // The ProductListing screen renders product data after loading
    await screen.findByTestId('loading-indicator');
  });

  it('mounts without throwing on a web-compatible stack navigator', () => {
    expect(() => render(<AppNavigator />)).not.toThrow();
  });
});
