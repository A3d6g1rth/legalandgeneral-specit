import { DiscountService } from '../src/discount/discount.service';
import { CartItem, Product } from '../src/types/domain';

describe('DiscountService', () => {
  let service: DiscountService;
  let products: Map<string, Product>;

  const prod002: Product = {
    id: 'prod-002',
    name: 'Sourdough Bread 800g',
    description: 'Hand-crafted sourdough',
    price: 250,
    stockLevel: 30,
    category: 'bakery',
  };

  const prod005: Product = {
    id: 'prod-005',
    name: 'Premium Ground Coffee 250g',
    description: 'Arabica blend',
    price: 750,
    stockLevel: 15,
    category: 'coffee',
  };

  const prod006: Product = {
    id: 'prod-006',
    name: 'Dark Chocolate Bar 100g',
    description: 'Dark chocolate',
    price: 200,
    stockLevel: 40,
    category: 'confectionery',
  };

  beforeEach(() => {
    service = new DiscountService();
    products = new Map([
      ['prod-002', prod002],
      ['prod-005', prod005],
      ['prod-006', prod006],
    ]);
  });

  describe('getAll()', () => {
    it('returns all 4 seeded discounts', () => {
      expect(service.getAll()).toHaveLength(4);
    });

    it('returns discount view objects with id, name, description, isActive', () => {
      const views = service.getDiscountViews();
      expect(views[0]).toMatchObject({ id: 'disc-001', name: 'Summer Sale', isActive: true });
    });
  });

  describe('evaluate() — percentage (disc-001: 10% off, min spend £20)', () => {
    it('applies 10% off when subtotal is exactly £20.00 (2000 pence)', () => {
      const items: CartItem[] = [{ productId: 'prod-005', quantity: 2, unitPrice: 750 }];
      // subtotal = 1500; below threshold (2000) — but let's test at 2000
      const items2: CartItem[] = [{ productId: 'prod-005', quantity: 1, unitPrice: 2000 }];
      const results = service.evaluate(items2, products);
      const summeSale = results.find((d) => d.discountId === 'disc-001');
      expect(summeSale).toBeDefined();
      expect(summeSale!.savingPence).toBe(200); // 10% of 2000
    });

    it('does NOT apply when subtotal is below £20.00', () => {
      const items: CartItem[] = [{ productId: 'prod-002', quantity: 1, unitPrice: 250 }];
      const results = service.evaluate(items, products);
      const summeSale = results.find((d) => d.discountId === 'disc-001');
      expect(summeSale).toBeUndefined();
    });

    it('applies 10% to a subtotal of £25.00 (2500 pence), saving 250 pence', () => {
      const items: CartItem[] = [{ productId: 'prod-005', quantity: 1, unitPrice: 2500 }];
      const results = service.evaluate(items, products);
      const summeSale = results.find((d) => d.discountId === 'disc-001');
      expect(summeSale!.savingPence).toBe(250);
    });
  });

  describe('evaluate() — bundle-percentage (disc-002: 15% off with bread + coffee)', () => {
    it('applies 15% off when Cart contains both prod-002 and prod-005', () => {
      const items: CartItem[] = [
        { productId: 'prod-002', quantity: 1, unitPrice: 250 },
        { productId: 'prod-005', quantity: 1, unitPrice: 750 },
      ];
      // subtotal = 1000
      const results = service.evaluate(items, products);
      const bundle = results.find((d) => d.discountId === 'disc-002');
      expect(bundle).toBeDefined();
      expect(bundle!.savingPence).toBe(150); // 15% of 1000
    });

    it('does NOT apply when only one of the required products is in Cart', () => {
      const items: CartItem[] = [{ productId: 'prod-002', quantity: 1, unitPrice: 250 }];
      const results = service.evaluate(items, products);
      const bundle = results.find((d) => d.discountId === 'disc-002');
      expect(bundle).toBeUndefined();
    });
  });

  describe('evaluate() — fixed-amount (disc-003: £5 off, min spend £35)', () => {
    it('applies £5.00 off when subtotal is exactly £35.00 (3500 pence)', () => {
      const items: CartItem[] = [{ productId: 'prod-005', quantity: 1, unitPrice: 3500 }];
      const results = service.evaluate(items, products);
      const bigBasket = results.find((d) => d.discountId === 'disc-003');
      expect(bigBasket).toBeDefined();
      expect(bigBasket!.savingPence).toBe(500);
    });

    it('does NOT apply when subtotal is below £35.00', () => {
      const items: CartItem[] = [{ productId: 'prod-005', quantity: 1, unitPrice: 750 }];
      const results = service.evaluate(items, products);
      const bigBasket = results.find((d) => d.discountId === 'disc-003');
      expect(bigBasket).toBeUndefined();
    });
  });

  describe('evaluate() — buy-x-get-y (disc-004: 3-for-2 chocolate)', () => {
    // "3-for-2": for every (buyQty+getQty)=3 items, 1 is free.
    // Formula: freeItems = floor(qty / (buyQty + getQty)) * getQty

    it('applies saving of 1 × unitPrice when quantity = 3 of prod-006', () => {
      const items: CartItem[] = [{ productId: 'prod-006', quantity: 3, unitPrice: 200 }];
      const results = service.evaluate(items, products);
      const threeForTwo = results.find((d) => d.discountId === 'disc-004');
      expect(threeForTwo).toBeDefined();
      expect(threeForTwo!.savingPence).toBe(200); // floor(3/3)*1*200 = 200
    });

    it('applies saving of 2 × unitPrice when quantity = 6 of prod-006 (2 sets of 3-for-2)', () => {
      const items: CartItem[] = [{ productId: 'prod-006', quantity: 6, unitPrice: 200 }];
      const results = service.evaluate(items, products);
      const threeForTwo = results.find((d) => d.discountId === 'disc-004');
      expect(threeForTwo!.savingPence).toBe(400); // floor(6/3)*1*200 = 400
    });

    it('does NOT apply when quantity is 2 of prod-006 (need 3 to qualify)', () => {
      const items: CartItem[] = [{ productId: 'prod-006', quantity: 2, unitPrice: 200 }];
      const results = service.evaluate(items, products);
      const threeForTwo = results.find((d) => d.discountId === 'disc-004');
      expect(threeForTwo).toBeUndefined();
    });

    it('does NOT apply when prod-006 is not in Cart', () => {
      const items: CartItem[] = [{ productId: 'prod-002', quantity: 5, unitPrice: 250 }];
      const results = service.evaluate(items, products);
      const threeForTwo = results.find((d) => d.discountId === 'disc-004');
      expect(threeForTwo).toBeUndefined();
    });
  });

  describe('getApplicableDiscountsForProduct()', () => {
    it('returns disc-004 for prod-006 (buy-x-get-y targets prod-006)', () => {
      const result = service.getApplicableDiscountsForProduct('prod-006');
      expect(result.map((d) => d.id)).toContain('disc-004');
    });

    it('returns disc-002 for prod-002 (bundle-percentage includes prod-002)', () => {
      const result = service.getApplicableDiscountsForProduct('prod-002');
      expect(result.map((d) => d.id)).toContain('disc-002');
    });

    it('returns disc-002 for prod-005 (bundle-percentage includes prod-005)', () => {
      const result = service.getApplicableDiscountsForProduct('prod-005');
      expect(result.map((d) => d.id)).toContain('disc-002');
    });

    it('returns empty array for prod-001 (no product-specific promotions)', () => {
      const result = service.getApplicableDiscountsForProduct('prod-001');
      expect(result).toHaveLength(0);
    });

    it('never returns spend-based discounts (disc-001 percentage, disc-003 fixed-amount)', () => {
      const forChocolate = service.getApplicableDiscountsForProduct('prod-006');
      expect(forChocolate.map((d) => d.id)).not.toContain('disc-001');
      expect(forChocolate.map((d) => d.id)).not.toContain('disc-003');

      const forMilk = service.getApplicableDiscountsForProduct('prod-001');
      expect(forMilk.map((d) => d.id)).not.toContain('disc-001');
      expect(forMilk.map((d) => d.id)).not.toContain('disc-003');
    });

    it('returns promotion summary objects with id, name, description', () => {
      const result = service.getApplicableDiscountsForProduct('prod-006');
      const chocolatePromo = result.find((d) => d.id === 'disc-004');
      expect(chocolatePromo).toMatchObject({
        id: 'disc-004',
        name: '3-for-2 Chocolate',
        description: expect.any(String),
      });
    });
  });

  describe('evaluate() — stacking', () => {
    it('applies all qualifying discounts simultaneously', () => {
      // prod-005 × 5 = 3750 (qualifies for Summer Sale ≥2000 and Big Basket ≥3500)
      // prod-002 × 1 = 250 (qualifies for bundle with prod-005)
      // prod-006 × 3 = 600 (qualifies for 3-for-2: floor(3/3)*1 = 1 free)
      const items: CartItem[] = [
        { productId: 'prod-005', quantity: 5, unitPrice: 750 }, // 3750
        { productId: 'prod-002', quantity: 1, unitPrice: 250 }, // 250
        { productId: 'prod-006', quantity: 3, unitPrice: 200 }, // 600
      ];
      // subtotal = 4600 pence
      const results = service.evaluate(items, products);
      const ids = results.map((d) => d.discountId);
      expect(ids).toContain('disc-001'); // percentage ≥ 2000
      expect(ids).toContain('disc-002'); // bundle prod-002 + prod-005
      expect(ids).toContain('disc-003'); // fixed-amount ≥ 3500
      expect(ids).toContain('disc-004'); // buy-x-get-y prod-006 qty=3
    });
  });
});
