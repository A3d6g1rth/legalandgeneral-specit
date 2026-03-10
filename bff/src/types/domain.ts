export type ProductCategory =
  | 'dairy'
  | 'bakery'
  | 'eggs'
  | 'oils'
  | 'coffee'
  | 'confectionery'
  | 'beverages';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number; // pence (integer)
  stockLevel: number; // committed stock; decremented on successful Checkout only
  category: ProductCategory;
}

export type CartStatus = 'active' | 'checked-out' | 'expired';

export interface CartItem {
  productId: string;
  quantity: number; // ≥ 1
  unitPrice: number; // snapshot of Product.price at add-time (pence)
}

export interface Cart {
  id: string;
  items: CartItem[];
  status: CartStatus;
  createdAt: Date;
  lastActiveAt: Date;
}

export type DiscountType = 'percentage' | 'fixed-amount' | 'bundle-percentage' | 'buy-x-get-y';

export type DiscountRule =
  | { type: 'percentage'; minSpendPence: number; percentageOff: number }
  | { type: 'fixed-amount'; minSpendPence: number; amountOffPence: number }
  | { type: 'bundle-percentage'; requiredProductIds: string[]; percentageOff: number }
  | { type: 'buy-x-get-y'; productId: string; buyQuantity: number; getQuantity: number };

export interface Discount {
  id: string;
  name: string;
  description: string;
  type: DiscountType;
  rule: DiscountRule;
  isActive: boolean;
}

export interface AppliedDiscount {
  discountId: string;
  discountName: string;
  savingPence: number;
  savingFormatted: string;
}

export interface OrderLineItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPricePence: number;
  unitPriceFormatted: string;
  lineTotalPence: number;
  lineTotalFormatted: string;
}

export interface OrderSummary {
  orderId: string;
  cartId: string;
  items: OrderLineItem[];
  subtotalPence: number;
  subtotalFormatted: string;
  appliedDiscounts: AppliedDiscount[];
  totalSavingsPence: number;
  totalSavingsFormatted: string;
  totalPence: number;
  totalFormatted: string;
  checkedOutAt: string; // ISO 8601
}

export interface InsufficientItem {
  productId: string;
  productName: string;
  requestedQuantity: number;
  availableQuantity: number;
}

export interface CheckoutFailure {
  reason: 'INSUFFICIENT_STOCK';
  insufficientItems: InsufficientItem[];
}

export interface PromotionSummary {
  id: string;
  name: string;
  description: string;
}

export function formatPence(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}

export function computeSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

export function totalReserved(productId: string, allCarts: Cart[]): number {
  return allCarts
    .filter((c) => c.status === 'active')
    .flatMap((c) => c.items)
    .filter((i) => i.productId === productId)
    .reduce((sum, i) => sum + i.quantity, 0);
}

export function availableStockForProduct(product: Product, allCarts: Cart[]): number {
  return product.stockLevel - totalReserved(product.id, allCarts);
}
