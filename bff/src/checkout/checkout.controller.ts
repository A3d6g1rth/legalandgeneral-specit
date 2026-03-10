import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { CheckoutService } from './checkout.service';

@Controller('carts')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post(':cartId/checkout')
  @HttpCode(HttpStatus.OK)
  checkout(@Param('cartId') cartId: string, @Res({ passthrough: true }) res: Response) {
    const result = this.checkoutService.checkout(cartId);
    if (result.result === 'FAILURE') {
      res.status(HttpStatus.UNPROCESSABLE_ENTITY);
    }
    return result;
  }
}
