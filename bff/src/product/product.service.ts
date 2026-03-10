import { Injectable, NotFoundException } from '@nestjs/common';
import { Cart, Product, PromotionSummary, availableStockForProduct, formatPence } from '../types/domain';
import { DiscountService } from '../discount/discount.service';

export interface ProductView {
  id: string;
  name: string;
  description: string;
  price: number;
  priceFormatted: string;
  stockLevel: number;
  availableStock: number;
  category: string;
  inStock: boolean;
  applicablePromotions: PromotionSummary[];
}

@Injectable()
export class ProductService {
  private readonly products: Map<string, Product> = new Map();

  constructor(private readonly discountService: DiscountService) {}

  addProduct(product: Product): void {
    this.products.set(product.id, product);
  }

  getStore(): Map<string, Product> {
    return this.products;
  }

  getAll(activeCarts: Cart[]): ProductView[] {
    return [...this.products.values()].map((p) => this.toView(p, activeCarts));
  }

  getById(id: string, activeCarts: Cart[]): ProductView {
    const product = this.products.get(id);
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return this.toView(product, activeCarts);
  }

  decrementStock(productId: string, quantity: number): void {
    const product = this.products.get(productId);
    if (!product) throw new NotFoundException(`Product ${productId} not found`);
    product.stockLevel = Math.max(0, product.stockLevel - quantity);
  }

  private toView(product: Product, activeCarts: Cart[]): ProductView {
    const available = availableStockForProduct(product, activeCarts);
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      priceFormatted: formatPence(product.price),
      stockLevel: product.stockLevel,
      availableStock: available,
      category: product.category,
      inStock: available > 0,
      applicablePromotions: this.discountService.getApplicableDiscountsForProduct(product.id),
    };
  }
}
