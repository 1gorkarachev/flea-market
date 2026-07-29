import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createCart } from '../api/carts';
import { useCart } from '../lib/cart';
import { openTelegramChat } from '../lib/telegram';

function unitPrice(product: { price: number; discountPercent: number }): number {
  if (!product.discountPercent) return product.price;
  return Math.round(product.price * (1 - product.discountPercent / 100));
}

export function CartPage() {
  const { lines, totalPrice, updateQty, removeItem, clear } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setError(null);
    setIsSubmitting(true);
    try {
      const cartId = await createCart(
        lines.map((line) => ({ product: line.product._id, size: line.size, qty: line.qty })),
      );
      const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME;
      openTelegramChat(`https://t.me/${botUsername}?start=cart_${cartId}`);
      clear();
    } catch {
      setError('Не удалось оформить заказ. Попробуйте ещё раз.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="page-transition mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="mb-4 text-slate-500">Корзина пуста</p>
        <Link to="/" className="text-sm font-medium text-slate-900 hover:underline">
          Перейти в каталог
        </Link>
      </div>
    );
  }

  return (
    <div className="page-transition mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Корзина</h1>

      <div className="space-y-3">
        {lines.map((line) => (
          <div
            key={`${line.product._id}_${line.size}`}
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
          >
            {line.product.images[0] && (
              <img
                src={line.product.images[0]}
                alt=""
                className="h-16 w-16 shrink-0 rounded-lg object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <Link
                to={`/products/${line.product._id}`}
                className="block truncate text-sm font-medium text-slate-900 hover:underline"
              >
                {line.product.name}
              </Link>
              <p className="text-xs text-slate-500">Размер: {line.size}</p>
              <p className="text-sm font-semibold text-slate-900">
                {unitPrice(line.product)} ₽
              </p>
            </div>
            <div className="flex items-center rounded-lg border border-slate-300">
              <button
                type="button"
                onClick={() => updateQty(line.product._id, line.size, Math.max(1, line.qty - 1))}
                className="px-2 py-1 text-slate-600 hover:text-slate-900"
              >
                −
              </button>
              <span className="min-w-6 text-center text-sm font-medium text-slate-900">
                {line.qty}
              </span>
              <button
                type="button"
                onClick={() => updateQty(line.product._id, line.size, line.qty + 1)}
                className="px-2 py-1 text-slate-600 hover:text-slate-900"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={() => removeItem(line.product._id, line.size)}
              className="rounded-lg px-2 py-1 text-sm text-red-600 hover:bg-red-50"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
        <span className="text-sm text-slate-600">Итого</span>
        <span className="text-xl font-bold text-slate-900">{totalPrice} ₽</span>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <button
        type="button"
        onClick={handleCheckout}
        disabled={isSubmitting}
        className="mt-4 w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {isSubmitting ? 'Оформляем…' : 'Оформить в Telegram'}
      </button>
    </div>
  );
}
