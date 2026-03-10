import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { CartService } from './cart.service';

@Injectable()
export class CartExpiryService {
  private readonly logger = new Logger(CartExpiryService.name);

  constructor(private readonly cartService: CartService) {}

  @Cron('*/30 * * * * *')
  handleCartExpiry(): void {
    this.cartService.expireInactiveCarts();
    this.logger.debug('Cart expiry check complete');
  }
}
