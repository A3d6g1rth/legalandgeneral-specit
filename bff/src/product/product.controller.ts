import { Controller, Get, Param } from '@nestjs/common';
import { ProductService } from './product.service';
import { CartService } from '../cart/cart.service';

@Controller('products')
export class ProductController {
  constructor(
    private readonly productService: ProductService,
    private readonly cartService: CartService,
  ) {}

  @Get()
  getProducts() {
    const activeCarts = this.cartService.getActiveCarts();
    return { products: this.productService.getAll(activeCarts) };
  }

  @Get(':id')
  getProductById(@Param('id') id: string) {
    const activeCarts = this.cartService.getActiveCarts();
    return this.productService.getById(id, activeCarts);
  }
}
