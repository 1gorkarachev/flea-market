import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchProduct, fetchRecommendedProducts } from '../api/products';
import type { Product } from '../types';
import { Carousel } from '../components/Carousel';
import { ProductCarousel } from '../components/ProductCarousel';
import { PageLoader } from '../components/Spinner';
import { useCart } from '../lib/cart';
import { getDiscountedPrice } from '../lib/price';

export function ProductPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [recommended, setRecommended] = useState<Product[]>([]);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    fetchProduct(id)
      .then((p) => {
        setProduct(p);
        setSelectedSize(p.variants.find((v) => v.stock > 0)?.size ?? null);
        setQty(1);
        setJustAdded(false);
      })
      .catch(() => setNotFound(true))
      .finally(() => setIsLoading(false));
  }, [id]);

  useEffect(() => {
    fetchRecommendedProducts().then(setRecommended);
  }, []);

  const selectedVariant = product?.variants.find((v) => v.size === selectedSize);

  function handleAddToCart() {
    if (!product || !selectedSize) return;
    addItem(product, selectedSize, qty);
    setJustAdded(true);
  }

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
              {product.variants.map((variant) => {
                const isSelected = selectedSize === variant.size;
                let wrapperClass = 'border-slate-300 text-slate-900 hover:border-slate-500';
                let subLabelClass = 'text-slate-500';
                if (variant.stock === 0) {
                  wrapperClass = 'cursor-not-allowed border-slate-100 text-slate-300';
                  subLabelClass = 'text-slate-300';
                } else if (isSelected) {
                  wrapperClass = 'border-slate-900 bg-slate-900 text-white';
                  subLabelClass = 'text-slate-300';
                }

                return (
                  <button
                    key={variant.size}
                    type="button"
                    disabled={variant.stock === 0}
                    onClick={() => {
                      setSelectedSize(variant.size);
                      setQty(1);
                      setJustAdded(false);
                    }}
                    className={`flex min-w-14 flex-col items-center gap-0.5 rounded-lg border px-3 py-1.5 transition-colors ${wrapperClass}`}
                  >
                    <span className={`text-sm ${variant.stock === 0 ? 'line-through' : ''}`}>
                      {variant.size}
                    </span>
                    <span className={`text-[11px] ${subLabelClass}`}>
                      {variant.stock > 0 ? `${variant.stock} шт.` : 'нет'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedVariant && (
            <div className="mt-4 flex items-center gap-3">
              <div className="flex items-center rounded-lg border border-slate-300">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3 py-2 text-slate-600 hover:text-slate-900"
                >
                  −
                </button>
                <span className="min-w-8 text-center text-sm font-medium text-slate-900">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(selectedVariant.stock, q + 1))}
                  className="px-3 py-2 text-slate-600 hover:text-slate-900"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Добавить в корзину
              </button>
            </div>
          )}

          {justAdded && (
            <p className="mt-3 text-sm text-slate-600">
              Добавлено в корзину.{' '}
              <Link to="/cart" className="font-medium text-slate-900 hover:underline">
                Перейти в корзину →
              </Link>
            </p>
          )}

          {!selectedVariant && product.variants.length > 0 && (
            <p className="mt-4 text-sm font-medium text-red-600">Нет доступных размеров</p>
          )}
        </div>
      </div>

      <ProductCarousel
        title="Рекомендуем"
        products={recommended.filter((p) => p._id !== product._id)}
      />
    </div>
  );
}
