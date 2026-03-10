import { CartExpiryService } from '../src/cart/cart-expiry.service';
import { CartService } from '../src/cart/cart.service';
import { ProductService } from '../src/product/product.service';
import { DiscountService } from '../src/discount/discount.service';

describe('CartExpiryService', () => {
  let cartService: CartService;
  let expiryService: CartExpiryService;

  beforeEach(() => {
    const mockDiscountService = { getApplicableDiscountsForProduct: jest.fn().mockReturnValue([]) } as unknown as DiscountService;
    const productService = new ProductService(mockDiscountService);
    cartService = new CartService(productService);
    expiryService = new CartExpiryService(cartService);
  });

  it('calls cartService.expireInactiveCarts() when the cron handler fires', () => {
    const spy = jest.spyOn(cartService, 'expireInactiveCarts');
    expiryService.handleCartExpiry();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('expired Carts have status "expired" after handleCartExpiry fires', () => {
    const cart = cartService.create();
    cart.lastActiveAt = new Date(Date.now() - 180_000); // 3 minutes ago
    expiryService.handleCartExpiry();
    expect(cart.status).toBe('expired');
  });

  it('active Carts remain active after handleCartExpiry fires', () => {
    const cart = cartService.create();
    expiryService.handleCartExpiry();
    expect(cart.status).toBe('active');
  });
});
