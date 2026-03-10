import { BadRequestException, ConflictException } from '@nestjs/common';
import { CheckoutService } from '../src/checkout/checkout.service';
import { CartService } from '../src/cart/cart.service';
import { ProductService } from '../src/product/product.service';
import { DiscountService } from '../src/discount/discount.service';
import { CartItem, CartStatus, Product } from '../src/types/domain';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'prod-001',
    name: 'Organic Whole Milk 2L',
    description: 'Fresh organic whole milk',
    price: 160,
    stockLevel: 50,
    category: 'dairy',
    ...overrides,
  };
}

function makeProductService(products: Product[]): ProductService {
  const mockDiscountService = { getApplicableDiscountsForProduct: jest.fn().mockReturnValue([]) } as unknown as DiscountService;
  const svc = new ProductService(mockDiscountService);
  for (const p of products) svc.addProduct(p);
  return svc;
}

function makeCartService(productService: ProductService): CartService {
  return new CartService(productService);
}

function makeDiscountService(): DiscountService {
  return new DiscountService();
}

describe('CheckoutService', () => {
  describe('Empty cart validation', () => {
    it('throws BadRequestException when cart is empty', () => {
      const productService = makeProductService([makeProduct()]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      expect(() => checkoutService.checkout(cart.id)).toThrow(BadRequestException);
    });
  });

  describe('Non-active cart validation', () => {
    it('throws ConflictException when cart is expired', () => {
      const productService = makeProductService([makeProduct()]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      // Manually expire
      cart.status = 'expired' as CartStatus;

      expect(() => checkoutService.checkout(cart.id)).toThrow(ConflictException);
    });

    it('throws ConflictException when cart is already checked-out', () => {
      const productService = makeProductService([makeProduct()]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cart.status = 'checked-out' as CartStatus;

      expect(() => checkoutService.checkout(cart.id)).toThrow(ConflictException);
    });
  });

  describe('Success path', () => {
    it('returns OrderSummary with correct totals on successful checkout', () => {
      const product = makeProduct({ id: 'prod-001', price: 300, stockLevel: 10 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-001', 2);

      const result = checkoutService.checkout(cart.id);

      expect(result.result).toBe('SUCCESS');
      expect(result.order).toBeDefined();
      expect(result.order!.items).toHaveLength(1);
      expect(result.order!.items[0].quantity).toBe(2);
      expect(result.order!.subtotalPence).toBe(600);
      expect(result.order!.totalPence).toBe(600); // no discount at £6
    });

    it('decrements product stock level on success', () => {
      const product = makeProduct({ id: 'prod-001', price: 300, stockLevel: 10 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-001', 3);
      checkoutService.checkout(cart.id);

      const updatedProduct = productService.getStore().get('prod-001')!;
      expect(updatedProduct.stockLevel).toBe(7);
    });

    it('sets cart status to checked-out on success', () => {
      const product = makeProduct({ id: 'prod-001', price: 300, stockLevel: 10 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-001', 2);
      checkoutService.checkout(cart.id);

      expect(cart.status).toBe('checked-out');
    });

    it('releases stock reservations on success (checked-out cart no longer reserves)', () => {
      const product = makeProduct({ id: 'prod-001', price: 160, stockLevel: 10 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-001', 5);
      checkoutService.checkout(cart.id);

      // After checkout, cart is 'checked-out' so its reservation is released
      // Another cart should be able to see stockLevel - purchased = 5 available
      const cart2 = cartService.create();
      // Should not throw — 5 units remain after decrement
      expect(() => cartService.addItem(cart2.id, 'prod-001', 5)).not.toThrow();
    });

    it('returns an orderId, cartId, and checkedOutAt timestamp', () => {
      const product = makeProduct({ id: 'prod-001', price: 300, stockLevel: 10 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-001', 1);
      const result = checkoutService.checkout(cart.id);

      expect(result.order!.orderId).toBeTruthy();
      expect(result.order!.cartId).toBe(cart.id);
      expect(typeof result.order!.checkedOutAt).toBe('string');
      expect(result.order!.checkedOutAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  describe('Discount application', () => {
    it('applies Summer Sale (10% off ≥ £20) at checkout', () => {
      // Need subtotal >= 2000 pence (£20)
      // prod-001: price 300, qty 7 = 2100p
      const product = makeProduct({ id: 'prod-001', price: 300, stockLevel: 20 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-001', 7); // 2100p

      const result = checkoutService.checkout(cart.id);
      expect(result.result).toBe('SUCCESS');
      const summDiscount = result.order!.appliedDiscounts.find(
        (d) => d.discountId === 'disc-001',
      );
      expect(summDiscount).toBeDefined();
      expect(summDiscount!.savingPence).toBe(210); // 10% of 2100
    });

    it('applies Coffee & Bread Bundle (15% off) when both products present', () => {
      // prod-002 (250p) + prod-005 (750p) = 1000p subtotal
      const bread = makeProduct({ id: 'prod-002', name: 'Sourdough Bread', price: 250, stockLevel: 10, category: 'bakery' });
      const coffee = makeProduct({ id: 'prod-005', name: 'Premium Ground Coffee', price: 750, stockLevel: 10, category: 'coffee' });
      const productService = makeProductService([bread, coffee]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-002', 1);
      cartService.addItem(cart.id, 'prod-005', 1);

      const result = checkoutService.checkout(cart.id);
      expect(result.result).toBe('SUCCESS');
      const bundleDiscount = result.order!.appliedDiscounts.find(
        (d) => d.discountId === 'disc-002',
      );
      expect(bundleDiscount).toBeDefined();
      expect(bundleDiscount!.savingPence).toBe(150); // floor(1000 * 15 / 100)
    });

    it('applies Big Basket Reward (£5 off ≥ £35) at checkout', () => {
      // Need >= 3500p. prod-001: 300p x 12 = 3600p
      const product = makeProduct({ id: 'prod-001', price: 300, stockLevel: 20 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-001', 12); // 3600p

      const result = checkoutService.checkout(cart.id);
      const bigBasket = result.order!.appliedDiscounts.find(
        (d) => d.discountId === 'disc-003',
      );
      expect(bigBasket).toBeDefined();
      expect(bigBasket!.savingPence).toBe(500);
    });

    it('applies 3-for-2 Chocolate discount when 3 or more bars in cart', () => {
      // prod-006: price 200p. qty=3 → 1 free → saving = 200p
      const choc = makeProduct({ id: 'prod-006', name: 'Dark Chocolate Bar', price: 200, stockLevel: 20, category: 'confectionery' });
      const productService = makeProductService([choc]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-006', 3);

      const result = checkoutService.checkout(cart.id);
      const threeForTwo = result.order!.appliedDiscounts.find(
        (d) => d.discountId === 'disc-004',
      );
      expect(threeForTwo).toBeDefined();
      expect(threeForTwo!.savingPence).toBe(200);
    });

    it('stacks Summer Sale and Big Basket when both qualify (subtotal >= 3500)', () => {
      const product = makeProduct({ id: 'prod-001', price: 300, stockLevel: 20 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-001', 12); // 3600p

      const result = checkoutService.checkout(cart.id);
      const appliedIds = result.order!.appliedDiscounts.map((d) => d.discountId);
      expect(appliedIds).toContain('disc-001'); // Summer Sale
      expect(appliedIds).toContain('disc-003'); // Big Basket
      expect(result.order!.totalSavingsPence).toBe(360 + 500); // 10% of 3600 + 500
    });
  });

  describe('Failure path — INSUFFICIENT_STOCK', () => {
    it('returns FAILURE result when stock is insufficient', () => {
      const product = makeProduct({ id: 'prod-001', price: 160, stockLevel: 2 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      // Manually put item in cart bypassing stock check (simulate stock depleted between add and checkout)
      (cart.items as CartItem[]).push({ productId: 'prod-001', quantity: 5, unitPrice: 160 });

      const result = checkoutService.checkout(cart.id);
      expect(result.result).toBe('FAILURE');
      expect(result.reason).toBe('INSUFFICIENT_STOCK');
      expect(result.insufficientItems).toHaveLength(1);
      expect(result.insufficientItems![0].productId).toBe('prod-001');
      expect(result.insufficientItems![0].requestedQuantity).toBe(5);
      expect(result.insufficientItems![0].availableQuantity).toBe(2);
    });

    it('does NOT decrement stock on failure', () => {
      const product = makeProduct({ id: 'prod-001', price: 160, stockLevel: 2 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      (cart.items as CartItem[]).push({ productId: 'prod-001', quantity: 5, unitPrice: 160 });

      checkoutService.checkout(cart.id);

      const updatedProduct = productService.getStore().get('prod-001')!;
      expect(updatedProduct.stockLevel).toBe(2); // unchanged
    });

    it('releases reservations (sets cart to checked-out) on failure', () => {
      const product = makeProduct({ id: 'prod-001', price: 160, stockLevel: 2 });
      const productService = makeProductService([product]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      (cart.items as CartItem[]).push({ productId: 'prod-001', quantity: 5, unitPrice: 160 });

      checkoutService.checkout(cart.id);

      expect(cart.status).toBe('checked-out');
    });

    it('includes all insufficient items in the response', () => {
      const prod1 = makeProduct({ id: 'prod-001', price: 160, stockLevel: 2 });
      const prod2 = makeProduct({ id: 'prod-002', name: 'Bread', price: 250, stockLevel: 1, category: 'bakery' });
      const productService = makeProductService([prod1, prod2]);
      const cartService = makeCartService(productService);
      const discountService = makeDiscountService();
      const checkoutService = new CheckoutService(cartService, productService, discountService);

      const cart = cartService.create();
      (cart.items as CartItem[]).push({ productId: 'prod-001', quantity: 5, unitPrice: 160 });
      (cart.items as CartItem[]).push({ productId: 'prod-002', quantity: 3, unitPrice: 250 });

      const result = checkoutService.checkout(cart.id);
      expect(result.insufficientItems).toHaveLength(2);
    });
  });
});
