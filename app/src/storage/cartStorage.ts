import { Platform } from 'react-native';

const CART_ID_KEY = 'cart_id';

export function saveCartId(cartId: string): void {
  if (Platform.OS !== 'web') return;
  window.sessionStorage.setItem(CART_ID_KEY, cartId);
}

export function loadCartId(): string | null {
  if (Platform.OS !== 'web') return null;
  return window.sessionStorage.getItem(CART_ID_KEY);
}

export function clearCartId(): void {
  if (Platform.OS !== 'web') return;
  window.sessionStorage.removeItem(CART_ID_KEY);
}
