import { Injectable } from '@nestjs/common';
import {
  AppliedDiscount,
  CartItem,
  Discount,
  Product,
  PromotionSummary,
  formatPence,
  computeSubtotal,
} from '../types/domain';

@Injectable()
export class DiscountService {
  private readonly discounts: Map<string, Discount> = new Map();

  constructor() {
    this.seed();
  }

  private seed(): void {
    const seedData: Discount[] = [
      {
        id: 'disc-001',
        name: 'Summer Sale',
        description: '10% off your order when you spend £20.00 or more',
        type: 'percentage',
        rule: { type: 'percentage', minSpendPence: 2000, percentageOff: 10 },
        isActive: true,
      },
      {
        id: 'disc-002',
        name: 'Coffee & Bread Bundle',
        description:
          'Buy Premium Ground Coffee and Sourdough Bread together, get 15% off',
        type: 'bundle-percentage',
        rule: {
          type: 'bundle-percentage',
          requiredProductIds: ['prod-002', 'prod-005'],
          percentageOff: 15,
        },
        isActive: true,
      },
      {
        id: 'disc-003',
        name: 'Big Basket Reward',
        description: '£5.00 off when you spend £35.00 or more',
        type: 'fixed-amount',
        rule: { type: 'fixed-amount', minSpendPence: 3500, amountOffPence: 500 },
        isActive: true,
      },
      {
        id: 'disc-004',
        name: '3-for-2 Chocolate',
        description: 'Buy 2 Dark Chocolate Bars, get a 3rd free',
        type: 'buy-x-get-y',
        rule: {
          type: 'buy-x-get-y',
          productId: 'prod-006',
          buyQuantity: 2,
          getQuantity: 1,
        },
        isActive: true,
      },
    ];

    for (const d of seedData) {
      this.discounts.set(d.id, d);
    }
  }

  getAll(): Discount[] {
    return [...this.discounts.values()].filter((d) => d.isActive);
  }

  getApplicableDiscountsForProduct(productId: string): PromotionSummary[] {
    return this.getAll()
      .filter((d) => {
        const rule = d.rule;
        if (rule.type === 'buy-x-get-y') return rule.productId === productId;
        if (rule.type === 'bundle-percentage') return rule.requiredProductIds.includes(productId);
        return false;
      })
      .map((d) => ({ id: d.id, name: d.name, description: d.description }));
  }

  getDiscountViews(): Array<{ id: string; name: string; description: string; isActive: boolean }> {
    return this.getAll().map((d) => ({
      id: d.id,
      name: d.name,
      description: d.description,
      isActive: d.isActive,
    }));
  }

  evaluate(items: CartItem[], products: Map<string, Product>): AppliedDiscount[] {
    if (items.length === 0) return [];

    const subtotal = computeSubtotal(items);
    const productIdsInCart = new Set(items.map((i) => i.productId));
    const applied: AppliedDiscount[] = [];

    for (const discount of this.getAll()) {
      const saving = this.evaluateDiscount(discount, items, subtotal, productIdsInCart, products);
      if (saving > 0) {
        applied.push({
          discountId: discount.id,
          discountName: discount.name,
          savingPence: saving,
          savingFormatted: formatPence(saving),
        });
      }
    }

    return applied;
  }

  private evaluateDiscount(
    discount: Discount,
    items: CartItem[],
    subtotal: number,
    productIdsInCart: Set<string>,
    products: Map<string, Product>,
  ): number {
    const rule = discount.rule;

    switch (rule.type) {
      case 'percentage': {
        if (subtotal < rule.minSpendPence) return 0;
        return Math.floor((subtotal * rule.percentageOff) / 100);
      }

      case 'fixed-amount': {
        if (subtotal < rule.minSpendPence) return 0;
        return rule.amountOffPence;
      }

      case 'bundle-percentage': {
        const allPresent = rule.requiredProductIds.every((id) => productIdsInCart.has(id));
        if (!allPresent) return 0;
        return Math.floor((subtotal * rule.percentageOff) / 100);
      }

      case 'buy-x-get-y': {
        const cartItem = items.find((i) => i.productId === rule.productId);
        if (!cartItem) return 0;
        // "3-for-2": for every (buyQty+getQty) items, getQty are free
        const freeUnits =
          Math.floor(cartItem.quantity / (rule.buyQuantity + rule.getQuantity)) * rule.getQuantity;
        if (freeUnits === 0) return 0;
        const product = products.get(rule.productId);
        const unitPrice = product ? product.price : cartItem.unitPrice;
        return freeUnits * unitPrice;
      }
    }
  }
}
