import { NotFoundException } from '@nestjs/common';
import { ProductService } from '../src/product/product.service';
import { Cart, Product, PromotionSummary } from '../src/types/domain';
import { DiscountService } from '../src/discount/discount.service';

describe('ProductService', () => {
  let service: ProductService;
  let mockDiscountService: jest.Mocked<Pick<DiscountService, 'getApplicableDiscountsForProduct'>>;

  const makeProduct = (id: string, stockLevel: number): Product => ({
    id,
    name: `Product ${id}`,
    description: 'Test product',
    price: 100,
    stockLevel,
    category: 'dairy',
  });

  const makeActiveCart = (productId: string, quantity: number): Cart => ({
    id: 'cart-1',
    items: [{ productId, quantity, unitPrice: 100 }],
    status: 'active',
    createdAt: new Date(),
    lastActiveAt: new Date(),
  });

  beforeEach(() => {
    mockDiscountService = {
      getApplicableDiscountsForProduct: jest.fn().mockReturnValue([]),
    };
    service = new ProductService(mockDiscountService as unknown as DiscountService);
  });

  describe('addProduct() + getAll()', () => {
    it('returns an empty list when no products have been added', () => {
      expect(service.getAll([])).toHaveLength(0);
    });

    it('returns the product after it has been added', () => {
      const p = makeProduct('prod-001', 50);
      service.addProduct(p);
      const all = service.getAll([]);
      expect(all).toHaveLength(1);
      expect(all[0].id).toBe('prod-001');
    });

    it('returns availableStock equal to stockLevel when no active carts', () => {
      service.addProduct(makeProduct('prod-001', 50));
      const all = service.getAll([]);
      expect(all[0].availableStock).toBe(50);
    });

    it('reduces availableStock by the quantity reserved in an active Cart', () => {
      service.addProduct(makeProduct('prod-001', 50));
      const cart = makeActiveCart('prod-001', 3);
      const all = service.getAll([cart]);
      expect(all[0].availableStock).toBe(47);
    });

    it('does NOT reduce availableStock for expired Carts', () => {
      service.addProduct(makeProduct('prod-001', 50));
      const expiredCart: Cart = { ...makeActiveCart('prod-001', 5), status: 'expired' };
      const all = service.getAll([expiredCart]);
      expect(all[0].availableStock).toBe(50);
    });

    it('sets inStock true when availableStock > 0', () => {
      service.addProduct(makeProduct('prod-001', 1));
      const all = service.getAll([]);
      expect(all[0].inStock).toBe(true);
    });

    it('sets inStock false when availableStock = 0', () => {
      service.addProduct(makeProduct('prod-001', 1));
      const cart = makeActiveCart('prod-001', 1);
      const all = service.getAll([cart]);
      expect(all[0].inStock).toBe(false);
    });

    it('formats price in pence as £X.XX', () => {
      service.addProduct({ ...makeProduct('prod-001', 10), price: 160 });
      const all = service.getAll([]);
      expect(all[0].priceFormatted).toBe('£1.60');
    });
  });

  describe('getById()', () => {
    it('returns the product view when found', () => {
      service.addProduct(makeProduct('prod-001', 20));
      const view = service.getById('prod-001', []);
      expect(view.id).toBe('prod-001');
    });

    it('throws NotFoundException for an unknown product id', () => {
      expect(() => service.getById('nonexistent', [])).toThrow(NotFoundException);
    });
  });

  describe('applicablePromotions in ProductView', () => {
    it('returns applicablePromotions: [] when DiscountService returns empty array', () => {
      mockDiscountService.getApplicableDiscountsForProduct.mockReturnValue([]);
      service.addProduct(makeProduct('prod-001', 10));
      const all = service.getAll([]);
      expect(all[0].applicablePromotions).toEqual([]);
    });

    it('returns applicablePromotions from DiscountService for getAll()', () => {
      const promos: PromotionSummary[] = [{ id: 'disc-004', name: '3-for-2 Chocolate', description: 'Buy 2, get 1 free' }];
      mockDiscountService.getApplicableDiscountsForProduct.mockReturnValue(promos);
      service.addProduct(makeProduct('prod-006', 40));
      const all = service.getAll([]);
      expect(all[0].applicablePromotions).toEqual(promos);
    });

    it('returns applicablePromotions from DiscountService for getById()', () => {
      const promos: PromotionSummary[] = [{ id: 'disc-002', name: 'Coffee & Bread Bundle', description: 'Buy together for 15% off' }];
      mockDiscountService.getApplicableDiscountsForProduct.mockReturnValue(promos);
      service.addProduct(makeProduct('prod-005', 15));
      const view = service.getById('prod-005', []);
      expect(view.applicablePromotions).toEqual(promos);
    });

    it('calls getApplicableDiscountsForProduct with the product id', () => {
      service.addProduct(makeProduct('prod-001', 10));
      service.getAll([]);
      expect(mockDiscountService.getApplicableDiscountsForProduct).toHaveBeenCalledWith('prod-001');
    });
  });

  describe('getStore()', () => {
    it('returns the internal Map for use by other services', () => {
      service.addProduct(makeProduct('prod-001', 10));
      const store = service.getStore();
      expect(store.get('prod-001')).toBeDefined();
    });
  });
});
