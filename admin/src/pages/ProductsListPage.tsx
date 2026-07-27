import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCategories } from '../api/categories';
import { deleteProduct, fetchAdminProducts } from '../api/products';
import { Spinner } from '../components/Spinner';
import type { Category, Product } from '../types';
import { ProductGender } from '../types';

const genderLabels: Record<ProductGender, string> = {
  [ProductGender.Male]: 'Мужское',
  [ProductGender.Female]: 'Женское',
  [ProductGender.Unisex]: 'Унисекс',
};

export function ProductsListPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const limit = 10;

  async function load() {
    setIsLoading(true);
    try {
      const data = await fetchAdminProducts({ page, limit, search, category });
      setItems(data.items);
      setTotal(data.total);
      setPages(data.pages);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchCategories().then(setCategories);
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, category]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm('Удалить товар?')) return;
    await deleteProduct(id);
    load();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Товары ({total})</h1>
        <Link
          to="/products/new"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          + Добавить товар
        </Link>
      </div>

      <div className="mb-4 flex gap-3">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по названию"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Найти
          </button>
        </form>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">Все категории</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Название</th>
              <th className="px-4 py-3">Категория</th>
              <th className="px-4 py-3">Пол</th>
              <th className="px-4 py-3">Цена</th>
              <th className="px-4 py-3">Остатки</th>
              <th className="px-4 py-3">Статус</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center">
                  <Spinner className="mx-auto h-6 w-6" />
                </td>
              </tr>
            )}
            {!isLoading && items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                  Товаров не найдено
                </td>
              </tr>
            )}
            {items.map((product) => (
              <tr key={product._id}>
                <td className="px-4 py-3 font-medium text-slate-900">{product.name}</td>
                <td className="px-4 py-3 text-slate-600">{product.category.name}</td>
                <td className="px-4 py-3 text-slate-600">{genderLabels[product.gender]}</td>
                <td className="px-4 py-3 text-slate-600">
                  {product.discountPercent > 0 ? (
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-400 line-through">{product.price} ₽</span>
                      <span className="font-medium text-red-600">
                        {Math.round(product.price * (1 - product.discountPercent / 100))} ₽{' '}
                        <span className="text-xs">(-{product.discountPercent}%)</span>
                      </span>
                    </div>
                  ) : (
                    <span>{product.price} ₽</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {product.variants.reduce((sum, v) => sum + v.stock, 0)} шт.
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${
                      product.isActive
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {product.isActive ? 'Активен' : 'Скрыт'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/products/${product._id}`}
                    className="mr-3 text-sm font-medium text-slate-700 hover:underline"
                  >
                    Изменить
                  </Link>
                  <button
                    onClick={() => handleDelete(product._id)}
                    className="text-sm font-medium text-red-600 hover:underline"
                  >
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Назад
          </button>
          <span className="text-sm text-slate-600">
            {page} / {pages}
          </span>
          <button
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Вперёд
          </button>
        </div>
      )}
    </div>
  );
}
