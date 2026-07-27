import { useEffect, useState, type FormEvent } from 'react';
import { createBrand, deleteBrand, fetchBrands, updateBrand } from '../api/brands';
import { PageLoader } from '../components/Spinner';
import type { Brand } from '../types';

function getErrorMessage(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === 'object' &&
    'response' in error &&
    error.response &&
    typeof error.response === 'object' &&
    'data' in error.response &&
    error.response.data &&
    typeof error.response.data === 'object' &&
    'message' in error.response.data &&
    typeof error.response.data.message === 'string'
  ) {
    return error.response.data.message;
  }
  return fallback;
}

export function BrandsListPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [error, setError] = useState<string | null>(null);

  function load() {
    setIsLoading(true);
    fetchBrands()
      .then(setBrands)
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setError(null);
    setIsCreating(true);
    try {
      await createBrand(newName.trim());
      setNewName('');
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось создать бренд'));
    } finally {
      setIsCreating(false);
    }
  }

  function startEdit(brand: Brand) {
    setEditingId(brand._id);
    setEditingName(brand.name);
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingName('');
  }

  async function handleSaveEdit(id: string) {
    if (!editingName.trim()) return;
    setError(null);
    try {
      await updateBrand(id, editingName.trim());
      cancelEdit();
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось сохранить бренд'));
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Удалить бренд?')) return;
    setError(null);
    try {
      await deleteBrand(id);
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось удалить бренд'));
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Бренды</h1>

      <form onSubmit={handleCreate} className="mb-6 flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Название нового бренда"
          required
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isCreating || !newName.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Добавить
        </button>
      </form>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {isLoading ? (
        <PageLoader />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {brands.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-slate-500">Брендов пока нет</div>
          )}
          <ul className="divide-y divide-slate-100">
            {brands.map((brand) => (
              <li key={brand._id} className="flex items-center gap-3 px-4 py-3">
                {editingId === brand._id ? (
                  <>
                    <input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      autoFocus
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                    />
                    <button
                      onClick={() => handleSaveEdit(brand._id)}
                      className="text-sm font-medium text-slate-900 hover:underline"
                    >
                      Сохранить
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="text-sm font-medium text-slate-500 hover:underline"
                    >
                      Отмена
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm text-slate-900">{brand.name}</span>
                    <button
                      onClick={() => startEdit(brand)}
                      className="text-sm font-medium text-slate-700 hover:underline"
                    >
                      Изменить
                    </button>
                    <button
                      onClick={() => handleDelete(brand._id)}
                      className="text-sm font-medium text-red-600 hover:underline"
                    >
                      Удалить
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
