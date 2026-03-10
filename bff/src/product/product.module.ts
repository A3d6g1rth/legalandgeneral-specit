import { Module } from '@nestjs/common';
import { ProductService } from './product.service';
import { DiscountModule } from '../discount/discount.module';

// Controller is registered in AppModule after CartModule is available
// to avoid circular dependency: ProductController → CartService → ProductService

@Module({
  imports: [DiscountModule],
  providers: [ProductService],
  exports: [ProductService],
})
export class ProductModule {}
