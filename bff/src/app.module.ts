import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ProductModule } from './product/product.module';
import { ProductController } from './product/product.controller';
import { CartModule } from './cart/cart.module';
import { CheckoutModule } from './checkout/checkout.module';
import { DiscountModule } from './discount/discount.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ProductModule,
    CartModule,
    CheckoutModule,
    DiscountModule,
    SeedModule,
  ],
  // ProductController declared here (not in ProductModule) to break
  // circular dependency: ProductController → CartService → ProductModule
  controllers: [ProductController],
})
export class AppModule {}
