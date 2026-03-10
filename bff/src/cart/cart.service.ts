import {
  BadRequestException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Cart, CartItem, availableStockForProduct, formatPence, computeSubtotal } from '../types/domain';
import { ProductService } from '../product/product.service';
import { DiscountService } from '../discount/discount.service';
import { AppliedDiscount } from '../types/domain';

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

@Injectable()
export class CartService {
  private readonly carts: Map<string, Cart> = new Map();

  constructor(private readonly productService: ProductService) {}

  create(): Cart {
    const now = new Date();
    const cart: Cart = {
      id: crypto.randomUUID(),
      items: [],
      status: 'active',
      createdAt: now,
      lastActiveAt: now,
    };
    this.carts.set(cart.id, cart);
    return cart;
  }

  getById(cartId: string): Cart {
    const cart = this.carts.get(cartId);
    if (!cart) throw new NotFoundException(`Cart ${cartId} not found`);
    if (cart.status === 'expired') {
      throw new GoneException(`Cart ${cartId} has expired due to inactivity. Please start a new cart.`);
    }
    return cart;
  }

  addItem(cartId: string, productId: string, quantity: number): Cart {
    const cart = this.getById(cartId);
    const productStore = this.productService.getStore();
    const product = productStore.get(productId);
    if (!product) throw new NotFoundException(`Product ${productId} not found`);

    // Compute available stock (excluding this cart's current reservation for this product)
    const allCarts = this.getAllCarts();
    const otherCarts = allCarts.filter((c) => c.id !== cartId && c.status === 'active');
    const otherCartsReserved = otherCarts
      .flatMap((c) => c.items)
      .filter((i) => i.productId === productId)
      .reduce((sum, i) => sum + i.quantity, 0);
    const available = product.stockLevel - otherCartsReserved;

    const existingIndex = cart.items.findIndex((i) => i.productId === productId);
    const existingQty = existingIndex >= 0 ? cart.items[existingIndex].quantity : 0;
    const newTotal = existingQty + quantity;

    if (newTotal > available) {
      throw new BadRequestException({
        error: 'INSUFFICIENT_STOCK',
        message: `Only ${available} units of ${product.name} are available`,
        productId,
        availableStock: available,
        requestedQuantity: quantity,
      });
    }

    if (existingIndex >= 0) {
      cart.items[existingIndex] = { ...cart.items[existingIndex], quantity: newTotal };
    } else {
      const cartItem: CartItem = { productId, quantity, unitPrice: product.price };
      cart.items.push(cartItem);
    }
    cart.lastActiveAt = new Date();
    return cart;
  }

  updateItem(cartId: string, productId: string, quantity: number): Cart {
    const cart = this.getById(cartId);
    const itemIndex = cart.items.findIndex((i) => i.productId === productId);
    if (itemIndex < 0) {
      throw new NotFoundException(`CartItem for product ${productId} not found in cart ${cartId}`);
    }

    if (quantity === 0) {
      cart.items.splice(itemIndex, 1);
      cart.lastActiveAt = new Date();
      return cart;
    }

    const productStore = this.productService.getStore();
    const product = productStore.get(productId);
    if (!product) throw new NotFoundException(`Product ${productId} not found`);

    // Available = stockLevel - other carts' reservations (excluding this cart)
    const allCarts = this.getAllCarts();
    const otherCarts = allCarts.filter((c) => c.id !== cartId && c.status === 'active');
    const otherCartsReserved = otherCarts
      .flatMap((c) => c.items)
      .filter((i) => i.productId === productId)
      .reduce((sum, i) => sum + i.quantity, 0);
    const available = product.stockLevel - otherCartsReserved;

    if (quantity > available) {
      throw new BadRequestException({
        error: 'INSUFFICIENT_STOCK',
        message: `Only ${available} units of ${product.name} are available`,
        productId,
        availableStock: available,
        requestedQuantity: quantity,
      });
    }

    cart.items[itemIndex] = { ...cart.items[itemIndex], quantity };
    cart.lastActiveAt = new Date();
    return cart;
  }

  removeItem(cartId: string, productId: string): Cart {
    const cart = this.getById(cartId);
    const itemIndex = cart.items.findIndex((i) => i.productId === productId);
    if (itemIndex < 0) {
      throw new NotFoundException(`CartItem for product ${productId} not found in cart ${cartId}`);
    }
    cart.items.splice(itemIndex, 1);
    cart.lastActiveAt = new Date();
    return cart;
  }

  expireInactiveCarts(): void {
    const cutoff = Date.now() - 120_000; // 2 minutes
    for (const cart of this.carts.values()) {
      if (cart.status === 'active' && cart.lastActiveAt.getTime() < cutoff) {
        cart.status = 'expired';
      }
    }
  }

  getActiveCarts(): Cart[] {
    return [...this.carts.values()].filter((c) => c.status === 'active');
  }

  getAllCarts(): Cart[] {
    return [...this.carts.values()];
  }

  buildCartView(cart: Cart, discountService?: DiscountService): CartView {
    const productStore = this.productService.getStore();
    const activeCarts = this.getActiveCarts();

    const itemViews: CartItemView[] = cart.items.map((item) => {
      const product = productStore.get(item.productId);
      const name = product ? product.name : item.productId;
      const available = product ? availableStockForProduct(product, activeCarts) : 0;
      const lineTotal = item.unitPrice * item.quantity;
      return {
        productId: item.productId,
        productName: name,
        quantity: item.quantity,
        unitPricePence: item.unitPrice,
        unitPriceFormatted: formatPence(item.unitPrice),
        lineTotalPence: lineTotal,
        lineTotalFormatted: formatPence(lineTotal),
        availableStock: available,
      };
    });

    const subtotal = computeSubtotal(cart.items);
    const appliedDiscounts: AppliedDiscount[] = discountService
      ? discountService.evaluate(cart.items, productStore)
      : [];
    const totalSavings = appliedDiscounts.reduce((sum, d) => sum + d.savingPence, 0);
    const total = Math.max(0, subtotal - totalSavings);

    return {
      cartId: cart.id,
      items: itemViews,
      subtotalPence: subtotal,
      subtotalFormatted: formatPence(subtotal),
      appliedDiscounts,
      totalPence: total,
      totalFormatted: formatPence(total),
      status: cart.status,
    };
  }
}
