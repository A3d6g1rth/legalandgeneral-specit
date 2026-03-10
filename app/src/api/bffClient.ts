import {
  Product,
  CartView,
  OrderSummary,
  DiscountView,
  CheckoutFailure,
} from '../types/domain';

const BASE_URL = process.env.EXPO_PUBLIC_BFF_URL ?? 'http://localhost:3000';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    let errorBody: unknown;
    try {
      errorBody = await res.json();
    } catch {
      errorBody = { message: res.statusText };
    }
    const err = new BffError(res.status, errorBody);
    throw err;
  }

  return res.json() as Promise<T>;
}

export class BffError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(`BFF request failed with status ${status}`);
  }
}

export async function getProducts(): Promise<Product[]> {
  const data = await request<{ products: Product[] }>('/products');
  return data.products;
}

export async function getProductById(id: string): Promise<Product> {
  return request<Product>(`/products/${id}`);
}

export async function getDiscounts(): Promise<DiscountView[]> {
  const data = await request<{ discounts: DiscountView[] }>('/discounts');
  return data.discounts;
}

export async function createCart(): Promise<CartView> {
  return request<CartView>('/carts', { method: 'POST' });
}

export async function getCart(cartId: string): Promise<CartView> {
  return request<CartView>(`/carts/${cartId}`);
}

export async function addCartItem(
  cartId: string,
  productId: string,
  quantity: number,
): Promise<CartView> {
  return request<CartView>(`/carts/${cartId}/items`, {
    method: 'POST',
    body: JSON.stringify({ productId, quantity }),
  });
}

export async function updateCartItem(
  cartId: string,
  productId: string,
  quantity: number,
): Promise<CartView> {
  return request<CartView>(`/carts/${cartId}/items/${productId}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
}

export async function removeCartItem(
  cartId: string,
  productId: string,
): Promise<CartView> {
  return request<CartView>(`/carts/${cartId}/items/${productId}`, {
    method: 'DELETE',
  });
}

export interface CheckoutResult {
  result: 'SUCCESS' | 'FAILURE';
  order?: OrderSummary;
  reason?: string;
  message?: string;
  insufficientItems?: CheckoutFailure['insufficientItems'];
}

export async function checkout(cartId: string): Promise<CheckoutResult> {
  const res = await fetch(`${BASE_URL}/carts/${cartId}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  // 422 is a domain failure — parse body and return it rather than throwing
  if (res.status === 422) {
    const body = (await res.json()) as CheckoutResult;
    return body;
  }

  if (!res.ok) {
    let errorBody: unknown;
    try {
      errorBody = await res.json();
    } catch {
      errorBody = { message: res.statusText };
    }
    throw new BffError(res.status, errorBody);
  }

  return res.json() as Promise<CheckoutResult>;
}
