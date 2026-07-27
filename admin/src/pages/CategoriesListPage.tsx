import { useEffect, useState, type FormEvent } from 'react';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from '../api/categories';
import { PageLoader } from '../components/Spinner';
import type { Category } from '../types';

interface TreeNode {
  category: Category;
  children: TreeNode[];
}

function buildTree(categories: Category[]): TreeNode[] {
  const byParent = new Map<string | null, Category[]>();
  for (const category of categories) {
    const key = category.parent ? category.parent._id : null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push(category);
  }

  function build(parentId: string | null): TreeNode[] {
    const siblings = (byParent.get(parentId) ?? [])
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name));
    return siblings.map((category) => ({ category, children: build(category._id) }));
  }

  return build(null);
}

// Категория и все её потомки любого уровня — нельзя выбрать в качестве
// родителя для самой себя (получился бы цикл в дереве).
function getSelfAndDescendantIds(categories: Category[], id: string): Set<string> {
  const result = new Set<string>([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of categories) {
      if (c.parent && result.has(c.parent._id) && !result.has(c._id)) {
        result.add(c._id);
        changed = true;
      }
    }
  }
  return result;
}

function flattenOptions(
  nodes: TreeNode[],
  excludeIds: Set<string>,
  depth = 0,
): { id: string; label: string }[] {
  const result: { id: string; label: string }[] = [];
  for (const node of nodes) {
    if (excludeIds.has(node.category._id)) continue;
    result.push(
      { id: node.category._id, label: '— '.repeat(depth) + node.category.name },
      ...flattenOptions(node.children, excludeIds, depth + 1),
    );
  }
  return result;
}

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

export function CategoriesListPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newParent, setNewParent] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingParent, setEditingParent] = useState('');
  const [error, setError] = useState<string | null>(null);

  function load() {
    setIsLoading(true);
    fetchCategories()
      .then(setCategories)
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  const tree = buildTree(categories);
  const createOptions = flattenOptions(tree, new Set());

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setError(null);
    setIsCreating(true);
    try {
      await createCategory(newName.trim(), newParent || null);
      setNewName('');
      setNewParent('');
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось создать категорию'));
    } finally {
      setIsCreating(false);
    }
  }

  function startEdit(category: Category) {
    setEditingId(category._id);
    setEditingName(category.name);
    setEditingParent(category.parent?._id ?? '');
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingName('');
    setEditingParent('');
  }

  async function handleSaveEdit(id: string) {
    if (!editingName.trim()) return;
    setError(null);
    try {
      await updateCategory(id, editingName.trim(), editingParent || null);
      cancelEdit();
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось сохранить категорию'));
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Удалить категорию?')) return;
    setError(null);
    try {
      await deleteCategory(id);
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось удалить категорию'));
    }
  }

  function renderNode(node: TreeNode, depth: number): React.ReactNode {
    const { category } = node;
    const isEditing = editingId === category._id;
    const editOptions = flattenOptions(tree, getSelfAndDescendantIds(categories, category._id));

    return (
      <li key={category._id}>
        <div className="flex items-center gap-3 px-4 py-3">
          <span style={{ paddingLeft: depth * 20 }} className="flex flex-1 items-center gap-2">
            {depth > 0 && <span className="text-slate-300">└</span>}
            {isEditing ? (
              <span className="flex flex-1 flex-wrap items-center gap-2">
                <input
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  autoFocus
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                />
                <select
                  value={editingParent}
                  onChange={(e) => setEditingParent(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                >
                  <option value="">— без родителя —</option>
                  {editOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </span>
            ) : (
              <span className="text-sm text-slate-900">{category.name}</span>
            )}
          </span>

          {isEditing ? (
            <>
              <button
                onClick={() => handleSaveEdit(category._id)}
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
              <button
                onClick={() => startEdit(category)}
                className="text-sm font-medium text-slate-700 hover:underline"
              >
                Изменить
              </button>
              <button
                onClick={() => handleDelete(category._id)}
                className="text-sm font-medium text-red-600 hover:underline"
              >
                Удалить
              </button>
            </>
          )}
        </div>
        {node.children.length > 0 && (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Категории</h1>

      <form onSubmit={handleCreate} className="mb-6 flex flex-wrap gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Название новой категории"
          required
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <select
          value={newParent}
          onChange={(e) => setNewParent(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">— без родителя —</option>
          {createOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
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
          {categories.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-slate-500">Категорий пока нет</div>
          )}
          <ul className="divide-y divide-slate-100">
            {tree.map((node) => renderNode(node, 0))}
          </ul>
        </div>
      )}
    </div>
  );
}
