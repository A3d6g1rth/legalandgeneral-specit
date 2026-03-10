import { BadRequestException, GoneException, NotFoundException } from '@nestjs/common';
import { CartService } from '../src/cart/cart.service';
import { ProductService } from '../src/product/product.service';
import { DiscountService } from '../src/discount/discount.service';
import { Product } from '../src/types/domain';

describe('CartService', () => {
  let cartService: CartService;
  let productService: ProductService;

  const prod001: Product = {
    id: 'prod-001',
    name: 'Organic Whole Milk 2L',
    description: 'Milk',
    price: 160,
    stockLevel: 50,
    category: 'dairy',
  };

  const prod002: Product = {
    id: 'prod-002',
    name: 'Sourdough Bread 800g',
    description: 'Bread',
    price: 250,
    stockLevel: 5,
    category: 'bakery',
  };

  beforeEach(() => {
    const mockDiscountService = { getApplicableDiscountsForProduct: jest.fn().mockReturnValue([]) } as unknown as DiscountService;
    productService = new ProductService(mockDiscountService);
    productService.addProduct(prod001);
    productService.addProduct(prod002);
    cartService = new CartService(productService);
  });

  describe('create()', () => {
    it('returns an active Cart with no items', () => {
      const cart = cartService.create();
      expect(cart.status).toBe('active');
      expect(cart.items).toHaveLength(0);
      expect(cart.id).toBeDefined();
    });

    it('returns distinct carts on each call', () => {
      const c1 = cartService.create();
      const c2 = cartService.create();
      expect(c1.id).not.toBe(c2.id);
    });
  });

  describe('getById()', () => {
    it('returns the Cart when it exists and is active', () => {
      const { id } = cartService.create();
      const cart = cartService.getById(id);
      expect(cart.id).toBe(id);
    });

    it('throws NotFoundException for an unknown cartId', () => {
      expect(() => cartService.getById('unknown')).toThrow(NotFoundException);
    });

    it('throws GoneException when Cart is expired', () => {
      const cart = cartService.create();
      // Force expiry
      cart.status = 'expired';
      expect(() => cartService.getById(cart.id)).toThrow(GoneException);
    });
  });

  describe('addItem()', () => {
    it('adds a new CartItem and updates lastActiveAt', () => {
      const cart = cartService.create();
      const before = cart.lastActiveAt;
      const updated = cartService.addItem(cart.id, 'prod-001', 3);
      expect(updated.items).toHaveLength(1);
      expect(updated.items[0].productId).toBe('prod-001');
      expect(updated.items[0].quantity).toBe(3);
      expect(updated.lastActiveAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
    });

    it('snapshots unitPrice from the Product at add-time', () => {
      const { id } = cartService.create();
      const cart = cartService.addItem(id, 'prod-001', 1);
      expect(cart.items[0].unitPrice).toBe(160);
    });

    it('accumulates quantity when the same productId is added again', () => {
      const { id } = cartService.create();
      cartService.addItem(id, 'prod-001', 2);
      const updated = cartService.addItem(id, 'prod-001', 3);
      expect(updated.items).toHaveLength(1);
      expect(updated.items[0].quantity).toBe(5); // 2 + 3, not 3
    });

    it('preserves the original unitPrice snapshot when accumulating', () => {
      const { id } = cartService.create();
      cartService.addItem(id, 'prod-001', 2);
      const updated = cartService.addItem(id, 'prod-001', 1);
      expect(updated.items[0].unitPrice).toBe(160);
    });

    it('throws BadRequestException when existingQty + requestedQty exceeds available stock', () => {
      // prod-002 stockLevel=5; add 3 first, then try to add 3 more (total 6 > 5)
      const { id } = cartService.create();
      cartService.addItem(id, 'prod-002', 3);
      expect(() => cartService.addItem(id, 'prod-002', 3)).toThrow(BadRequestException);
    });

    it('allows adding up to exactly the available stock when accumulating', () => {
      // prod-002 stockLevel=5; add 3 first, then add 2 more (total 5 = 5, allowed)
      const { id } = cartService.create();
      cartService.addItem(id, 'prod-002', 3);
      const updated = cartService.addItem(id, 'prod-002', 2);
      expect(updated.items[0].quantity).toBe(5);
    });

    it('throws BadRequestException when quantity exceeds available stock', () => {
      const { id } = cartService.create();
      expect(() => cartService.addItem(id, 'prod-001', 9999)).toThrow(BadRequestException);
    });

    it('accounts for other carts reservations when checking available stock', () => {
      // prod-002 has stockLevel=5; reserve 4 in another cart
      const cart1 = cartService.create();
      cartService.addItem(cart1.id, 'prod-002', 4);
      // Now only 1 left — trying to add 2 should fail
      const cart2 = cartService.create();
      expect(() => cartService.addItem(cart2.id, 'prod-002', 2)).toThrow(BadRequestException);
    });

    it('throws NotFoundException when product does not exist', () => {
      const { id } = cartService.create();
      expect(() => cartService.addItem(id, 'nonexistent', 1)).toThrow(NotFoundException);
    });

    it('throws GoneException when Cart is expired', () => {
      const cart = cartService.create();
      cart.status = 'expired';
      expect(() => cartService.addItem(cart.id, 'prod-001', 1)).toThrow(GoneException);
    });
  });

  describe('updateItem()', () => {
    it('updates the CartItem quantity and adjusts the reservation', () => {
      const { id } = cartService.create();
      cartService.addItem(id, 'prod-001', 2);
      const updated = cartService.updateItem(id, 'prod-001', 4);
      expect(updated.items[0].quantity).toBe(4);
    });

    it('removes the CartItem when quantity is 0', () => {
      const { id } = cartService.create();
      cartService.addItem(id, 'prod-001', 2);
      const updated = cartService.updateItem(id, 'prod-001', 0);
      expect(updated.items).toHaveLength(0);
    });

    it('throws NotFoundException when CartItem does not exist', () => {
      const { id } = cartService.create();
      expect(() => cartService.updateItem(id, 'prod-001', 3)).toThrow(NotFoundException);
    });

    it('throws BadRequestException when new quantity exceeds available stock', () => {
      const { id } = cartService.create();
      cartService.addItem(id, 'prod-001', 1);
      // StockLevel=50, reserved 1 by this cart. Available for increase = 50 (own reservation excluded from check)
      // 9999 should exceed
      expect(() => cartService.updateItem(id, 'prod-001', 9999)).toThrow(BadRequestException);
    });
  });

  describe('removeItem()', () => {
    it('removes the CartItem from the Cart', () => {
      const { id } = cartService.create();
      cartService.addItem(id, 'prod-001', 2);
      const updated = cartService.removeItem(id, 'prod-001');
      expect(updated.items).toHaveLength(0);
    });

    it('throws NotFoundException when CartItem does not exist', () => {
      const { id } = cartService.create();
      expect(() => cartService.removeItem(id, 'prod-001')).toThrow(NotFoundException);
    });
  });

  describe('expireInactiveCarts()', () => {
    it('marks Carts with lastActiveAt > 120s ago as expired', () => {
      const cart = cartService.create();
      // Set lastActiveAt to 3 minutes ago
      cart.lastActiveAt = new Date(Date.now() - 180_000);
      cartService.expireInactiveCarts();
      expect(cart.status).toBe('expired');
    });

    it('does NOT expire Carts that were active within 120s', () => {
      const cart = cartService.create();
      cartService.expireInactiveCarts();
      expect(cart.status).toBe('active');
    });

    it('expired Cart reservations no longer count toward available stock', () => {
      const cart = cartService.create();
      cartService.addItem(cart.id, 'prod-002', 5); // reserves all 5 of prod-002
      // Force expire
      cart.lastActiveAt = new Date(Date.now() - 180_000);
      cartService.expireInactiveCarts();
      // Now create a new cart and try to add 5 — should succeed
      const cart2 = cartService.create();
      const updated = cartService.addItem(cart2.id, 'prod-002', 5);
      expect(updated.items[0].quantity).toBe(5);
    });
  });

  describe('getActiveCarts()', () => {
    it('returns only Carts with status active', () => {
      const c1 = cartService.create();
      const c2 = cartService.create();
      c2.status = 'expired';
      const active = cartService.getActiveCarts();
      expect(active).toContain(c1);
      expect(active).not.toContain(c2);
    });
  });
});
