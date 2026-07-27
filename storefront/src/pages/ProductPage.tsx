import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchProduct, fetchRecommendedProducts } from '../api/products';
import type { Product } from '../types';
import { Carousel } from '../components/Carousel';
import { ProductCarousel } from '../components/ProductCarousel';
import { PageLoader } from '../components/Spinner';
import { getDiscountedPrice } from '../lib/price';

export function ProductPage() {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [recommended, setRecommended] = useState<Product[]>([]);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    fetchProduct(id)
      .then(setProduct)
      .catch(() => setNotFound(true))
      .finally(() => setIsLoading(false));
  }, [id]);

  useEffect(() => {
    fetchRecommendedProducts().then(setRecommended);
  }, []);

  if (isLoading) {
    return (
      <div className="page-transition mx-auto max-w-6xl px-4 py-8">
        <PageLoader />
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="page-transition mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="mb-4 text-slate-500">Товар не найден</p>
        <Link to="/" className="text-sm font-medium text-slate-900 hover:underline">
          Вернуться в каталог
        </Link>
      </div>
    );
  }

  return (
    <div className="page-transition mx-auto max-w-6xl px-4 py-8">
      <Link to="/" className="mb-6 inline-block text-sm text-slate-500 hover:text-slate-900">
        ← Назад в каталог
      </Link>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <Carousel
            key={product._id}
            images={product.images}
            alt={product.name}
            className="aspect-square rounded-xl bg-slate-100"
            showArrows
            showDots
          />
        </div>

        <div>
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {product.category.name}
          </span>
          <h1 className="mb-2 mt-1 text-2xl font-semibold text-slate-900">{product.name}</h1>
          {product.brand && <p className="mb-4 text-sm text-slate-500">Бренд: {product.brand.name}</p>}
          {product.discountPercent > 0 ? (
            <div className="mb-6 flex items-center gap-3">
              <p className="text-2xl font-bold text-red-600">{getDiscountedPrice(product)} ₽</p>
              <p className="text-lg text-slate-400 line-through">{product.price} ₽</p>
              <span className="rounded-full bg-red-600 px-2 py-1 text-xs font-semibold text-white">
                -{product.discountPercent}%
              </span>
            </div>
          ) : (
            <p className="mb-6 text-2xl font-bold text-slate-900">{product.price} ₽</p>
          )}

          {product.description && (
            <p className="mb-6 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          )}

          {product.color && (
            <p className="mb-4 text-sm text-slate-600">
              <span className="font-medium text-slate-900">Цвет:</span> {product.color}
            </p>
          )}

          <div>
            <h2 className="mb-2 text-sm font-medium text-slate-900">Размеры в наличии</h2>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((variant) => (
                <div
                  key={variant.size}
                  className={`flex min-w-14 flex-col items-center gap-0.5 rounded-lg border px-3 py-1.5 ${
                    variant.stock > 0
                      ? 'border-slate-300 text-slate-900'
                      : 'border-slate-100 text-slate-300'
                  }`}
                >
                  <span className={`text-sm ${variant.stock === 0 ? 'line-through' : ''}`}>
                    {variant.size}
                  </span>
                  <span className={`text-[11px] ${variant.stock > 0 ? 'text-slate-500' : 'text-slate-300'}`}>
                    {variant.stock > 0 ? `${variant.stock} шт.` : 'нет'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ProductCarousel
        title="Рекомендуем"
        products={recommended.filter((p) => p._id !== product._id)}
      />
    </div>
  );
}
