import { Injectable, OnModuleInit } from '@nestjs/common';
import { ProductService } from '../product/product.service';
import { Product } from '../types/domain';

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(private readonly productService: ProductService) {}

  onModuleInit(): void {
    this.seedProducts();
  }

  private seedProducts(): void {
    const products: Product[] = [
      {
        id: 'prod-001',
        name: 'Organic Whole Milk 2L',
        description: 'Fresh organic whole milk from free-range cows',
        price: 160,
        stockLevel: 50,
        category: 'dairy',
      },
      {
        id: 'prod-002',
        name: 'Sourdough Bread 800g',
        description: 'Hand-crafted 800g sourdough loaf, baked fresh daily',
        price: 250,
        stockLevel: 30,
        category: 'bakery',
      },
      {
        id: 'prod-003',
        name: 'Free-Range Eggs 12-pack',
        description: 'Dozen free-range eggs from local farms',
        price: 300,
        stockLevel: 25,
        category: 'eggs',
      },
      {
        id: 'prod-004',
        name: 'Extra Virgin Olive Oil 500ml',
        description: 'Cold-pressed extra virgin olive oil from Mediterranean groves',
        price: 699,
        stockLevel: 20,
        category: 'oils',
      },
      {
        id: 'prod-005',
        name: 'Premium Ground Coffee 250g',
        description: 'Single-origin Arabica blend, medium roast, ground for filter',
        price: 750,
        stockLevel: 15,
        category: 'coffee',
      },
      {
        id: 'prod-006',
        name: 'Dark Chocolate Bar 100g',
        description: '70% cocoa dark chocolate, ethically sourced',
        price: 200,
        stockLevel: 40,
        category: 'confectionery',
      },
      {
        id: 'prod-007',
        name: 'Sparkling Water 1L',
        description: 'Natural sparkling mineral water',
        price: 89,
        stockLevel: 100,
        category: 'beverages',
      },
    ];

    for (const product of products) {
      this.productService.addProduct(product);
    }
  }
}
