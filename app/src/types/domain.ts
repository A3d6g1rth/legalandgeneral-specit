export interface PromotionSummary {
  id: string;
  name: string;
  description: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number; // pence
  priceFormatted: string;
  stockLevel: number;
  availableStock: number;
  category: string;
  inStock: boolean;
  applicablePromotions: PromotionSummary[];
}

export interface CartItemView {
  productId: string;
  productName: string;
  quantity: number;
  unitPricePence: number;
  unitPriceFormatted: string;
  lineTotalPence: number;
  lineTotalFormatted: string;
  availableStock: number;
}

export interface AppliedDiscount {
  discountId: string;
  discountName: string;
  savingPence: number;
  savingFormatted: string;
}

export interface CartView {
  cartId: string;
  items: CartItemView[];
  subtotalPence: number;
  subtotalFormatted: string;
  appliedDiscounts: AppliedDiscount[];
  totalPence: number;
  totalFormatted: string;
  status: string;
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
  checkedOutAt: string;
}

export interface InsufficientItem {
  productId: string;
  productName: string;
  requestedQuantity: number;
  availableQuantity: number;
}

export interface CheckoutFailure {
  reason: 'INSUFFICIENT_STOCK';
  message: string;
  insufficientItems: InsufficientItem[];
}

export interface DiscountView {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
}
