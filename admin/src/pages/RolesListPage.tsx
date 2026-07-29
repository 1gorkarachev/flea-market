import { useEffect, useState, type FormEvent } from 'react';
import { createRole, deleteRole, fetchRoles, updateRole } from '../api/roles';
import { PageLoader } from '../components/Spinner';
import { Permission, type Role } from '../types';

const permissionLabels: Record<Permission, string> = {
  [Permission.Products]: 'Товары',
  [Permission.Categories]: 'Категории',
  [Permission.Brands]: 'Бренды',
  [Permission.Orders]: 'Заказы',
  [Permission.Users]: 'Пользователи и роли',
};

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

function togglePermission(list: Permission[], permission: Permission): Permission[] {
  return list.includes(permission) ? list.filter((p) => p !== permission) : [...list, permission];
}

export function RolesListPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newPermissions, setNewPermissions] = useState<Permission[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingPermissions, setEditingPermissions] = useState<Permission[]>([]);

  function load() {
    setIsLoading(true);
    fetchRoles()
      .then(setRoles)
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
      await createRole({ name: newName.trim(), permissions: newPermissions });
      setNewName('');
      setNewPermissions([]);
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось создать роль'));
    } finally {
      setIsCreating(false);
    }
  }

  function startEdit(role: Role) {
    setEditingId(role._id);
    setEditingName(role.name);
    setEditingPermissions(role.permissions);
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit(id: string) {
    if (!editingName.trim()) return;
    setError(null);
    try {
      await updateRole(id, { name: editingName.trim(), permissions: editingPermissions });
      cancelEdit();
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось сохранить роль'));
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Удалить роль?')) return;
    setError(null);
    try {
      await deleteRole(id);
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось удалить роль'));
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Роли</h1>

      <form
        onSubmit={handleCreate}
        className="mb-6 space-y-3 rounded-xl border border-slate-200 bg-white p-4"
      >
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Название новой роли"
          required
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <div className="flex flex-wrap gap-4">
          {Object.values(Permission).map((permission) => (
            <label key={permission} className="flex items-center gap-1.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={newPermissions.includes(permission)}
                onChange={() => setNewPermissions(togglePermission(newPermissions, permission))}
              />
              {permissionLabels[permission]}
            </label>
          ))}
        </div>
        <button
          type="submit"
          disabled={isCreating || !newName.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Добавить роль
        </button>
      </form>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {isLoading ? (
        <PageLoader />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {roles.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-slate-500">Ролей пока нет</div>
          )}
          <ul className="divide-y divide-slate-100">
            {roles.map((role) => (
              <li key={role._id} className="px-4 py-3">
                {editingId === role._id ? (
                  <div className="space-y-3">
                    <input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      autoFocus
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-4">
                      {Object.values(Permission).map((permission) => (
                        <label
                          key={permission}
                          className="flex items-center gap-1.5 text-sm text-slate-700"
                        >
                          <input
                            type="checkbox"
                            checked={editingPermissions.includes(permission)}
                            onChange={() =>
                              setEditingPermissions(togglePermission(editingPermissions, permission))
                            }
                          />
                          {permissionLabels[permission]}
                        </label>
                      ))}
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleSaveEdit(role._id)}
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
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                        {role.name}
                        {role.isSystem && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-500">
                            системная
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {role.permissions.length === 0
                          ? 'Без доступа к разделам'
                          : role.permissions.map((p) => permissionLabels[p]).join(', ')}
                      </div>
                    </div>
                    <button
                      onClick={() => startEdit(role)}
                      className="text-sm font-medium text-slate-700 hover:underline"
                    >
                      Изменить
                    </button>
                    {!role.isSystem && (
                      <button
                        onClick={() => handleDelete(role._id)}
                        className="text-sm font-medium text-red-600 hover:underline"
                      >
                        Удалить
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
