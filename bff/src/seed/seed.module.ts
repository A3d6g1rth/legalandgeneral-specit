import { Module } from '@nestjs/common';
import { SeedService } from './seed.service';
import { ProductModule } from '../product/product.module';

@Module({
  imports: [ProductModule],
  providers: [SeedService],
})
export class SeedModule {}
