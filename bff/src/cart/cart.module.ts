import { Module } from '@nestjs/common';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { CartExpiryService } from './cart-expiry.service';
import { ProductModule } from '../product/product.module';
import { DiscountModule } from '../discount/discount.module';

@Module({
  imports: [ProductModule, DiscountModule],
  controllers: [CartController],
  providers: [CartService, CartExpiryService],
  exports: [CartService],
})
export class CartModule {}
