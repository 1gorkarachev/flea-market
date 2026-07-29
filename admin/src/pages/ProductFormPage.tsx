import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchBrands } from '../api/brands';
import { fetchCategories } from '../api/categories';
import {
  createProduct,
  fetchAdminProduct,
  updateProduct,
  type ProductInput,
} from '../api/products';
import { uploadImage } from '../api/uploads';
import { PageLoader } from '../components/Spinner';
import { ProductGender, type Brand, type Category } from '../types';

const emptyForm: ProductInput = {
  name: '',
  description: '',
  category: '',
  gender: ProductGender.Unisex,
  brand: '',
  color: '',
  price: 0,
  discountPercent: 0,
  images: [''],
  variants: [{ size: '', stock: 0 }],
  isActive: true,
  isRecommended: false,
};

// Строит плоский список категорий с отступами по глубине вложенности,
// чтобы дерево категорий можно было показать в обычном <select>.
function buildCategoryOptions(categories: Category[]): { id: string; label: string }[] {
  const byParent = new Map<string | null, Category[]>();
  for (const category of categories) {
    const key = category.parent ? category.parent._id : null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push(category);
  }

  function walk(parentId: string | null, depth: number): { id: string; label: string }[] {
    const siblings = (byParent.get(parentId) ?? [])
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name));
    return siblings.flatMap((category) => [
      { id: category._id, label: '— '.repeat(depth) + category.name },
      ...walk(category._id, depth + 1),
    ]);
  }

  return walk(null, 0);
}

export function ProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState<ProductInput>(emptyForm);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const categoryOptions = buildCategoryOptions(categories);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .finally(() => setCategoriesLoaded(true));
    fetchBrands().then(setBrands);
  }, []);

  useEffect(() => {
    if (isEditing || categories.length === 0) return;
    setForm((prev) => (prev.category ? prev : { ...prev, category: categories[0]._id }));
  }, [categories, isEditing]);

  useEffect(() => {
    if (!id) return;
    fetchAdminProduct(id)
      .then((product) =>
        setForm({
          name: product.name,
          description: product.description,
          category: product.category._id,
          gender: product.gender,
          brand: product.brand?._id ?? '',
          color: product.color ?? '',
          price: product.price,
          discountPercent: product.discountPercent ?? 0,
          images: product.images.length ? product.images : [''],
          variants: product.variants.length ? product.variants : [{ size: '', stock: 0 }],
          isActive: product.isActive,
          isRecommended: product.isRecommended,
        }),
      )
      .finally(() => setIsLoading(false));
  }, [id]);

  function updateVariant(index: number, field: 'size' | 'stock', value: string) {
    setForm((prev) => {
      const variants = [...prev.variants];
      variants[index] = {
        ...variants[index],
        [field]: field === 'stock' ? Number(value) : value,
      };
      return { ...prev, variants };
    });
  }

  function addVariant() {
    setForm((prev) => ({ ...prev, variants: [...prev.variants, { size: '', stock: 0 }] }));
  }

  function removeVariant(index: number) {
    setForm((prev) => ({ ...prev, variants: prev.variants.filter((_, i) => i !== index) }));
  }

  function updateImage(index: number, value: string) {
    setForm((prev) => {
      const images = [...prev.images];
      images[index] = value;
      return { ...prev, images };
    });
  }

  function addImage() {
    setForm((prev) => ({ ...prev, images: [...prev.images, ''] }));
  }

  function removeImage(index: number) {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  }

  async function handleImageFileChange(index: number, file: File | undefined) {
    if (!file) return;
    setUploadingIndex(index);
    setError(null);
    try {
      const url = await uploadImage(file);
      updateImage(index, url);
    } catch {
      setError('Не удалось загрузить изображение');
    } finally {
      setUploadingIndex(null);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSaving(true);

    const payload: ProductInput = {
      ...form,
      brand: form.brand || null,
      images: form.images.map((i) => i.trim()).filter(Boolean),
      variants: form.variants.filter((v) => v.size.trim().length > 0),
    };

    try {
      if (isEditing && id) {
        await updateProduct(id, payload);
      } else {
        await createProduct(payload);
      }
      navigate('/products');
    } catch {
      setError('Не удалось сохранить товар. Проверьте поля формы.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading || !categoriesLoaded) {
    return <PageLoader />;
  }

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">
        {isEditing ? 'Редактирование товара' : 'Новый товар'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">Название</label>
          <input
            id="name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium text-slate-700">Описание</label>
          <textarea
            id="description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="category" className="mb-1 block text-sm font-medium text-slate-700">Категория</label>
            <select
              id="category"
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            >
              {categories.length === 0 && <option value="">Нет категорий</option>}
              {categoryOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="gender" className="mb-1 block text-sm font-medium text-slate-700">Пол</label>
            <select
              id="gender"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as ProductGender })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            >
              <option value={ProductGender.Male}>Мужское</option>
              <option value={ProductGender.Female}>Женское</option>
              <option value={ProductGender.Unisex}>Унисекс</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label htmlFor="brand" className="mb-1 block text-sm font-medium text-slate-700">Бренд</label>
            <select
              id="brand"
              value={form.brand ?? ''}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            >
              <option value="">— без бренда —</option>
              {brands.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="color" className="mb-1 block text-sm font-medium text-slate-700">Цвет</label>
            <input
              id="color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="price" className="mb-1 block text-sm font-medium text-slate-700">Цена, ₽</label>
            <input
              id="price"
              type="number"
              min={0}
              required
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="discountPercent" className="mb-1 block text-sm font-medium text-slate-700">
              Скидка, %
            </label>
            <input
              id="discountPercent"
              type="number"
              min={0}
              max={100}
              value={form.discountPercent}
              onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            />
          </div>
          {form.discountPercent > 0 && (
            <div className="flex flex-col justify-end pb-2 text-sm">
              <span className="text-slate-500 line-through">{form.price} ₽</span>
              <span className="font-semibold text-slate-900">
                {Math.round(form.price * (1 - form.discountPercent / 100))} ₽ со скидкой
              </span>
            </div>
          )}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-700">Изображения</label>
            <button type="button" onClick={addImage} className="text-sm text-slate-600 hover:underline">
              + добавить
            </button>
          </div>
          <div className="space-y-2">
            {form.images.map((image, index) => (
              <div key={index} className="flex items-center gap-2">
                {image && (
                  <img
                    src={image}
                    alt=""
                    className="h-10 w-10 rounded-md border border-slate-200 object-cover"
                  />
                )}
                <input
                  value={image}
                  onChange={(e) => updateImage(index, e.target.value)}
                  placeholder="https://… или загрузите файл"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                />
                <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">
                  {uploadingIndex === index ? 'Загрузка…' : 'Загрузить'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    disabled={uploadingIndex !== null}
                    onChange={(e) => {
                      void handleImageFileChange(index, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {form.images.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="rounded-lg border border-slate-300 px-3 text-sm text-red-600 hover:bg-red-50"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-700">
              Размеры и остатки
            </label>
            <button type="button" onClick={addVariant} className="text-sm text-slate-600 hover:underline">
              + добавить размер
            </button>
          </div>
          <div className="space-y-2">
            {form.variants.map((variant, index) => (
              <div key={index} className="flex gap-2">
                <input
                  value={variant.size}
                  onChange={(e) => updateVariant(index, 'size', e.target.value)}
                  placeholder="Размер, напр. 42"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  value={variant.stock}
                  onChange={(e) => updateVariant(index, 'stock', e.target.value)}
                  placeholder="Остаток"
                  className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                />
                {form.variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariant(index)}
                    className="rounded-lg border border-slate-300 px-3 text-sm text-red-600 hover:bg-red-50"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            <span>Показывать на витрине</span>
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.isRecommended}
              onChange={(e) => setForm({ ...form, isRecommended: e.target.checked })}
            />
            <span>Рекомендованный товар (карусель на главной и в карточке товара)</span>
          </label>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {isSaving ? 'Сохранение…' : 'Сохранить'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
