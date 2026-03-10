import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { DiscountService } from '../discount/discount.service';

@Controller('carts')
export class CartController {
  constructor(
    private readonly cartService: CartService,
    private readonly discountService: DiscountService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  createCart() {
    const cart = this.cartService.create();
    return this.cartService.buildCartView(cart, this.discountService);
  }

  @Get(':cartId')
  getCart(@Param('cartId') cartId: string) {
    const cart = this.cartService.getById(cartId);
    return this.cartService.buildCartView(cart, this.discountService);
  }

  @Post(':cartId/items')
  addItem(
    @Param('cartId') cartId: string,
    @Body() body: { productId: string; quantity: number },
  ) {
    const cart = this.cartService.addItem(cartId, body.productId, body.quantity);
    return this.cartService.buildCartView(cart, this.discountService);
  }

  @Patch(':cartId/items/:productId')
  updateItem(
    @Param('cartId') cartId: string,
    @Param('productId') productId: string,
    @Body() body: { quantity: number },
  ) {
    const cart = this.cartService.updateItem(cartId, productId, body.quantity);
    return this.cartService.buildCartView(cart, this.discountService);
  }

  @Delete(':cartId/items/:productId')
  removeItem(
    @Param('cartId') cartId: string,
    @Param('productId') productId: string,
  ) {
    const cart = this.cartService.removeItem(cartId, productId);
    return this.cartService.buildCartView(cart, this.discountService);
  }
}
