import type { Product } from '../types';

export function getDiscountedPrice(product: Pick<Product, 'price' | 'discountPercent'>): number {
  if (!product.discountPercent) return product.price;
  return Math.round(product.price * (1 - product.discountPercent / 100));
}
