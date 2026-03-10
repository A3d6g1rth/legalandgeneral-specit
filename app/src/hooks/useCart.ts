import { useState, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import * as bffClient from '../api/bffClient';
import { CartView } from '../types/domain';
import { saveCartId, loadCartId, clearCartId } from '../storage/cartStorage';

export interface UseCartReturn {
  cartId: string | null;
  cart: CartView | null;
  loading: boolean;
  error: string | null;
  cartExpired: boolean;
  addItem: (productId: string, quantity: number) => Promise<void>;
  updateItem: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
  checkout: () => Promise<bffClient.CheckoutResult | null>;
  resetCart: () => void;
}

export function useCart(): UseCartReturn {
  const [cartId, setCartId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cartExpired, setCartExpired] = useState(false);

  // On web: restore Cart session from sessionStorage on mount
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const storedId = loadCartId();
    if (!storedId) return;
    bffClient.getCart(storedId).then((restored) => {
      setCartId(restored.cartId);
      setCart(restored);
    }).catch((err: unknown) => {
      const status = (err != null && typeof err === 'object' && 'status' in err)
        ? (err as { status: number }).status
        : 0;
      if (status === 410) {
        clearCartId();
        setCartExpired(true);
      }
    });
  }, []);

  const ensureCart = useCallback(async (): Promise<string> => {
    if (cartId) return cartId;
    const newCart = await bffClient.createCart();
    setCartId(newCart.cartId);
    setCart(newCart);
    saveCartId(newCart.cartId);
    return newCart.cartId;
  }, [cartId]);

  const handleError = useCallback((err: unknown): string => {
    if (err instanceof bffClient.BffError) {
      if (err.status === 410) {
        setCartExpired(true);
        setCartId(null);
        setCart(null);
        return 'Your cart has expired due to inactivity. Please start a new shopping session.';
      }
      const body = err.body as Record<string, unknown>;
      if (body?.message) return String(body.message);
    }
    if (err instanceof Error) return err.message;
    return 'An unexpected error occurred.';
  }, []);

  const addItem = useCallback(
    async (productId: string, quantity: number) => {
      setLoading(true);
      setError(null);
      try {
        const id = await ensureCart();
        const updated = await bffClient.addCartItem(id, productId, quantity);
        setCart(updated);
      } catch (err) {
        setError(handleError(err));
      } finally {
        setLoading(false);
      }
    },
    [ensureCart, handleError],
  );

  const updateItem = useCallback(
    async (productId: string, quantity: number) => {
      if (!cartId) return;
      setLoading(true);
      setError(null);
      try {
        const updated = await bffClient.updateCartItem(cartId, productId, quantity);
        setCart(updated);
      } catch (err) {
        setError(handleError(err));
      } finally {
        setLoading(false);
      }
    },
    [cartId, handleError],
  );

  const removeItem = useCallback(
    async (productId: string) => {
      if (!cartId) return;
      setLoading(true);
      setError(null);
      try {
        const updated = await bffClient.removeCartItem(cartId, productId);
        setCart(updated);
      } catch (err) {
        setError(handleError(err));
      } finally {
        setLoading(false);
      }
    },
    [cartId, handleError],
  );

  const refreshCart = useCallback(async () => {
    if (!cartId) return;
    setLoading(true);
    setError(null);
    try {
      const updated = await bffClient.getCart(cartId);
      setCart(updated);
    } catch (err) {
      setError(handleError(err));
    } finally {
      setLoading(false);
    }
  }, [cartId, handleError]);

  const checkout = useCallback(async (): Promise<bffClient.CheckoutResult | null> => {
    if (!cartId) return null;
    setLoading(true);
    setError(null);
    try {
      const result = await bffClient.checkout(cartId);
      if (result.result === 'SUCCESS') {
        clearCartId();
        setCartId(null);
        setCart(null);
      }
      return result;
    } catch (err) {
      setError(handleError(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, [cartId, handleError]);

  const resetCart = useCallback(() => {
    clearCartId();
    setCartId(null);
    setCart(null);
    setError(null);
    setCartExpired(false);
  }, []);

  return {
    cartId,
    cart,
    loading,
    error,
    cartExpired,
    addItem,
    updateItem,
    removeItem,
    refreshCart,
    checkout,
    resetCart,
  };
}
