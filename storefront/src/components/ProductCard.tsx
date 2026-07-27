import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { Carousel } from './Carousel';
import { getDiscountedPrice } from '../lib/price';

export function ProductCard({ product }: { product: Product }) {
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const hasDiscount = product.discountPercent > 0;

  return (
    <Link
      to={`/products/${product._id}`}
      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-md"
    >
      <div className="relative">
        <Carousel
          images={product.images}
          alt={product.name}
          className="aspect-square w-full"
          showArrows
          showDots
        />
        {hasDiscount && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-red-600 px-2 py-1 text-xs font-semibold text-white">
            -{product.discountPercent}%
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        {product.brand && <span className="text-xs text-slate-500">{product.brand.name}</span>}
        <h3 className="text-sm font-medium text-slate-900">{product.name}</h3>
        <div className="mt-auto flex items-end justify-between pt-2">
          {hasDiscount ? (
            <div className="flex flex-col">
              <span className="text-xs text-slate-400 line-through">{product.price} ₽</span>
              <span className="text-base font-semibold text-red-600">
                {getDiscountedPrice(product)} ₽
              </span>
            </div>
          ) : (
            <span className="text-base font-semibold text-slate-900">{product.price} ₽</span>
          )}
          {totalStock > 0 ? (
            <span className="text-xs text-slate-500">В наличии: {totalStock} шт.</span>
          ) : (
            <span className="text-xs font-medium text-red-600">Нет в наличии</span>
          )}
        </div>
      </div>
    </Link>
  );
}
