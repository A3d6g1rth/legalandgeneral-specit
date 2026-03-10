/**
 * @jest-environment jsdom
 */
import { Platform } from 'react-native';
import { saveCartId, loadCartId, clearCartId } from '../src/storage/cartStorage';

// Helpers to simulate Platform.OS
function setPlatform(os: 'web' | 'ios' | 'android') {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

describe('cartStorage (web)', () => {
  beforeEach(() => {
    setPlatform('web');
    window.sessionStorage.clear();
  });

  afterEach(() => {
    setPlatform('ios');
  });

  it('saveCartId writes cartId to sessionStorage', () => {
    saveCartId('cart-abc-123');
    expect(window.sessionStorage.getItem('cart_id')).toBe('cart-abc-123');
  });

  it('loadCartId reads cartId from sessionStorage', () => {
    window.sessionStorage.setItem('cart_id', 'cart-xyz-456');
    expect(loadCartId()).toBe('cart-xyz-456');
  });

  it('loadCartId returns null when no cartId is stored', () => {
    expect(loadCartId()).toBeNull();
  });

  it('clearCartId removes the cart_id key', () => {
    window.sessionStorage.setItem('cart_id', 'cart-to-clear');
    clearCartId();
    expect(window.sessionStorage.getItem('cart_id')).toBeNull();
  });
});

describe('cartStorage (native — no-op)', () => {
  beforeEach(() => {
    setPlatform('ios');
  });

  it('saveCartId is a no-op on native', () => {
    expect(() => saveCartId('cart-123')).not.toThrow();
  });

  it('loadCartId returns null on native', () => {
    expect(loadCartId()).toBeNull();
  });

  it('clearCartId is a no-op on native', () => {
    expect(() => clearCartId()).not.toThrow();
  });
});
