import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchBrands } from '../api/brands';
import { fetchCategories } from '../api/categories';
import { fetchProducts, fetchRecommendedProducts } from '../api/products';
import { ProductCard } from '../components/ProductCard';
import { ProductCarousel } from '../components/ProductCarousel';
import { PageLoader } from '../components/Spinner';
import type { Brand, Category, Product } from '../types';
import { ProductGender, ProductSort } from '../types';

const sortLabels: Record<ProductSort, string> = {
  [ProductSort.Newest]: 'Сначала новые',
  [ProductSort.PriceAsc]: 'Сначала дешевле',
  [ProductSort.PriceDesc]: 'Сначала дороже',
};

type SelectableGender = typeof ProductGender.Male | typeof ProductGender.Female;

const selectableGenders: SelectableGender[] = [ProductGender.Male, ProductGender.Female];

const genderLabels: Record<SelectableGender, string> = {
  [ProductGender.Male]: 'Мужчинам',
  [ProductGender.Female]: 'Женщинам',
};

const titleByGender: Record<SelectableGender | '', string> = {
  '': 'Каталог одежды и обуви',
  [ProductGender.Male]: 'Мужчинам',
  [ProductGender.Female]: 'Женщинам',
};

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const gender = (searchParams.get('gender') as SelectableGender | null) ?? '';
  // Мужское/женское всегда показывает унисекс-товары тоже
  const genderFilter = gender ? [gender, ProductGender.Unisex] : undefined;

  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [categoryPath, setCategoryPath] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brand, setBrand] = useState('');
  const [brands, setBrands] = useState<Brand[]>([]);
  const [sort, setSort] = useState<ProductSort>(ProductSort.Newest);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [recommended, setRecommended] = useState<Product[]>([]);
  const limit = 12;

  // Самая специфичная выбранная категория — бэкенд сам раскрывает всё её поддерево
  const category = categoryPath.at(-1) ?? '';

  // Пилюли по уровням: сначала верхний уровень, при выборе — дочерние
  // категории выбранного узла, и так вглубь, пока есть подкатегории.
  const categoryLevels: Category[][] = [];
  {
    let parentId: string | null = null;
    for (let level = 0; ; level += 1) {
      const options = categories.filter((c) => (c.parent ? c.parent._id : null) === parentId);
      if (options.length === 0) break;
      categoryLevels.push(options);
      const selected = categoryPath[level];
      if (!selected) break;
      parentId = selected;
    }
  }

  function selectCategory(level: number, id: string | null) {
    setCategoryPath((prev) => (id ? [...prev.slice(0, level), id] : prev.slice(0, level)));
    setPage(1);
  }

  useEffect(() => {
    fetchCategories().then(setCategories);
    fetchBrands().then(setBrands);
  }, []);

  useEffect(() => {
    setIsLoading(true);
    fetchProducts({ page, limit, category, brand, sort, gender: genderFilter, search })
      .then((data) => {
        setItems(data.items);
        setTotal(data.total);
        setPages(data.pages);
      })
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, category, brand, sort, gender, search]);

  useEffect(() => {
    fetchRecommendedProducts().then(setRecommended);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  function handleGenderChange(value: SelectableGender | '') {
    setPage(1);
    setSearchParams(value ? { gender: value } : {});
  }

  return (
    <div className="page-transition mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">{titleByGender[gender]}</h1>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => handleGenderChange('')}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            gender === '' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          Все
        </button>
        {selectableGenders.map((g) => (
          <button
            key={g}
            onClick={() => handleGenderChange(g)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              gender === g ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {genderLabels[g]}
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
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
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as ProductSort);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          {Object.values(ProductSort).map((s) => (
            <option key={s} value={s}>
              {sortLabels[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-6 space-y-2">
        {categoryLevels.map((options, level) => (
          <div key={level} className="flex flex-wrap gap-2">
            <button
              onClick={() => selectCategory(level, null)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                !categoryPath[level] ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Все
            </button>
            {options.map((c) => (
              <button
                key={c._id}
                onClick={() => selectCategory(level, c._id)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                  categoryPath[level] === c._id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        ))}
      </div>

      {brands.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => {
              setBrand('');
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              brand === '' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Все бренды
          </button>
          {brands.map((b) => (
            <button
              key={b._id}
              onClick={() => {
                setBrand(b._id);
                setPage(1);
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                brand === b._id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      )}

      {isLoading && <PageLoader />}

      {!isLoading && items.length === 0 && (
        <div className="py-16 text-center text-slate-500">Ничего не найдено</div>
      )}

      {!isLoading && items.length > 0 && (
        <>
          <p className="mb-4 text-sm text-slate-500">Найдено товаров: {total}</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </>
      )}

      {pages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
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

      <ProductCarousel title="Рекомендуем" products={recommended} />
    </div>
  );
}
