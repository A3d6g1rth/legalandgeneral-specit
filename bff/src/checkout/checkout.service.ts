import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { CartService } from '../cart/cart.service';
import { ProductService } from '../product/product.service';
import { DiscountService } from '../discount/discount.service';
import {
  AppliedDiscount,
  InsufficientItem,
  OrderLineItem,
  OrderSummary,
  formatPence,
  computeSubtotal,
} from '../types/domain';

export interface CheckoutSuccess {
  result: 'SUCCESS';
  order: OrderSummary;
  reason?: undefined;
  insufficientItems?: undefined;
}

export interface CheckoutFailureResult {
  result: 'FAILURE';
  reason: 'INSUFFICIENT_STOCK';
  message: string;
  insufficientItems: InsufficientItem[];
  order?: undefined;
}

export type CheckoutResult = CheckoutSuccess | CheckoutFailureResult;

@Injectable()
export class CheckoutService {
  constructor(
    private readonly cartService: CartService,
    private readonly productService: ProductService,
    private readonly discountService: DiscountService,
  ) {}

  checkout(cartId: string): CheckoutResult {
    // Step 1: Validate cart exists and is active
    const allCarts = this.cartService.getAllCarts();
    const cart = allCarts.find((c) => c.id === cartId);

    if (!cart) {
      throw new BadRequestException({ error: 'NOT_FOUND', message: `Cart ${cartId} not found` });
    }

    if (cart.status !== 'active') {
      throw new ConflictException({
        error: 'CART_NOT_ACTIVE',
        message: `Cart ${cartId} has already been checked out or has expired.`,
      });
    }

    if (cart.items.length === 0) {
      throw new BadRequestException({
        error: 'EMPTY_CART',
        message: 'Cannot checkout an empty cart.',
      });
    }

    const productStore = this.productService.getStore();

    // Step 2: Check stock availability for each item
    // Available = stockLevel - OTHER active carts' reservations (not this cart)
    const otherActiveCarts = this.cartService
      .getActiveCarts()
      .filter((c) => c.id !== cartId);

    const insufficientItems: InsufficientItem[] = [];

    for (const item of cart.items) {
      const product = productStore.get(item.productId);
      if (!product) continue;

      const otherReserved = otherActiveCarts
        .flatMap((c) => c.items)
        .filter((i) => i.productId === item.productId)
        .reduce((sum, i) => sum + i.quantity, 0);

      const available = product.stockLevel - otherReserved;

      if (item.quantity > available) {
        insufficientItems.push({
          productId: item.productId,
          productName: product.name,
          requestedQuantity: item.quantity,
          availableQuantity: available,
        });
      }
    }

    // Step 3: If insufficient stock — release reservations, return failure
    if (insufficientItems.length > 0) {
      cart.status = 'checked-out'; // releases reservations
      return {
        result: 'FAILURE',
        reason: 'INSUFFICIENT_STOCK',
        message: 'Checkout failed: some items are no longer available in the requested quantities.',
        insufficientItems,
      };
    }

    // Step 4: Evaluate discounts
    const appliedDiscounts: AppliedDiscount[] = this.discountService.evaluate(
      cart.items,
      productStore,
    );

    // Step 5: Decrement stock
    for (const item of cart.items) {
      this.productService.decrementStock(item.productId, item.quantity);
    }

    // Step 6 & 7: Set cart to checked-out (releases reservations)
    cart.status = 'checked-out';

    // Step 8: Build OrderSummary
    const subtotal = computeSubtotal(cart.items);
    const totalSavings = appliedDiscounts.reduce((sum, d) => sum + d.savingPence, 0);
    const total = Math.max(0, subtotal - totalSavings);

    const items: OrderLineItem[] = cart.items.map((item) => {
      const product = productStore.get(item.productId);
      const lineTotal = item.unitPrice * item.quantity;
      return {
        productId: item.productId,
        productName: product ? product.name : item.productId,
        quantity: item.quantity,
        unitPricePence: item.unitPrice,
        unitPriceFormatted: formatPence(item.unitPrice),
        lineTotalPence: lineTotal,
        lineTotalFormatted: formatPence(lineTotal),
      };
    });

    const order: OrderSummary = {
      orderId: crypto.randomUUID(),
      cartId,
      items,
      subtotalPence: subtotal,
      subtotalFormatted: formatPence(subtotal),
      appliedDiscounts,
      totalSavingsPence: totalSavings,
      totalSavingsFormatted: formatPence(totalSavings),
      totalPence: total,
      totalFormatted: formatPence(total),
      checkedOutAt: new Date().toISOString(),
    };

    return { result: 'SUCCESS', order };
  }
}
