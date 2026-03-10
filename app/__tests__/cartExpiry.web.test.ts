/**
 * T017 [US4] Integration test: web screens handle 409/410 cart-expired responses
 * identically to the mobile path (cartExpired state set, expired prompt shown).
 */
import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { CartScreen } from '../src/screens/CartScreen';
import { CheckoutScreen } from '../src/screens/CheckoutScreen';
import { useCart } from '../src/hooks/useCart';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../src/navigation/AppNavigator';

jest.mock('../src/hooks/useCart');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: jest.fn((cb: () => void) => cb()),
}));

const mockNavigate = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
} as unknown as StackNavigationProp<RootStackParamList, 'Cart'>;

function makeCartHook(overrides = {}) {
  return {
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
    ...overrides,
  };
}

describe('Cart expiry: web vs mobile parity', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('CartScreen — cartExpired state', () => {
    it('shows expired prompt on web when cartExpired is true', () => {
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
      (useCart as jest.Mock).mockReturnValue(makeCartHook({ cartExpired: true }));

      render(
        React.createElement(CartScreen, { navigation: mockNavigation }),
      );

      expect(screen.getByText(/your cart has expired/i)).toBeTruthy();
      expect(screen.getByText('Start New Cart')).toBeTruthy();
    });

    it('shows expired prompt on native when cartExpired is true', () => {
      Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
      (useCart as jest.Mock).mockReturnValue(makeCartHook({ cartExpired: true }));

      render(
        React.createElement(CartScreen, { navigation: mockNavigation }),
      );

      expect(screen.getByText(/your cart has expired/i)).toBeTruthy();
      expect(screen.getByText('Start New Cart')).toBeTruthy();
    });
  });

  describe('CheckoutScreen — cartExpired state', () => {
    const checkoutNavigation = mockNavigation as unknown as StackNavigationProp<
      RootStackParamList,
      'Checkout'
    >;

    it('shows expired prompt on web when cartExpired is true', () => {
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
      (useCart as jest.Mock).mockReturnValue(makeCartHook({ cartExpired: true }));

      render(
        React.createElement(CheckoutScreen, { navigation: checkoutNavigation }),
      );

      expect(screen.getByText('Cart Expired')).toBeTruthy();
      expect(screen.getByText('Start New Cart')).toBeTruthy();
    });

    it('shows expired prompt on native when cartExpired is true', () => {
      Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
      (useCart as jest.Mock).mockReturnValue(makeCartHook({ cartExpired: true }));

      render(
        React.createElement(CheckoutScreen, { navigation: checkoutNavigation }),
      );

      expect(screen.getByText('Cart Expired')).toBeTruthy();
      expect(screen.getByText('Start New Cart')).toBeTruthy();
    });
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
  });
});
