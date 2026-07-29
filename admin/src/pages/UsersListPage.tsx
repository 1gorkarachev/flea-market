import { useEffect, useState, type FormEvent } from 'react';
import { fetchRoles } from '../api/roles';
import { createUser, deleteUser, fetchUsers, updateUser } from '../api/users';
import { PageLoader } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import type { Role, User } from '../types';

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

export function UsersListPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRoleId, setNewRoleId] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState('');
  const [editingPassword, setEditingPassword] = useState('');
  const [editingRoleId, setEditingRoleId] = useState('');

  function load() {
    setIsLoading(true);
    Promise.all([fetchUsers(), fetchRoles()])
      .then(([u, r]) => {
        setUsers(u);
        setRoles(r);
        setNewRoleId((prev) => prev || r[0]?._id || '');
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newEmail.trim() || !newPassword || !newRoleId) return;
    setError(null);
    setIsCreating(true);
    try {
      await createUser({ email: newEmail.trim(), password: newPassword, roleId: newRoleId });
      setNewEmail('');
      setNewPassword('');
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось создать пользователя'));
    } finally {
      setIsCreating(false);
    }
  }

  function startEdit(user: User) {
    setEditingId(user._id);
    setEditingEmail(user.email);
    setEditingPassword('');
    setEditingRoleId(user.role._id);
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit(id: string) {
    if (!editingEmail.trim() || !editingRoleId) return;
    setError(null);
    try {
      await updateUser(id, {
        email: editingEmail.trim(),
        roleId: editingRoleId,
        ...(editingPassword ? { password: editingPassword } : {}),
      });
      cancelEdit();
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось сохранить пользователя'));
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Удалить пользователя?')) return;
    setError(null);
    try {
      await deleteUser(id);
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось удалить пользователя'));
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Пользователи</h1>

      <form
        onSubmit={handleCreate}
        className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-4"
      >
        <input
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          placeholder="Email"
          type="email"
          required
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <input
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Пароль"
          type="password"
          minLength={6}
          required
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <select
          value={newRoleId}
          onChange={(e) => setNewRoleId(e.target.value)}
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          {roles.map((role) => (
            <option key={role._id} value={role._id}>
              {role.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={isCreating || !newEmail.trim() || !newPassword || !newRoleId}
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
          {users.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-slate-500">
              Пользователей пока нет
            </div>
          )}
          <ul className="divide-y divide-slate-100">
            {users.map((user) => (
              <li key={user._id} className="px-4 py-3">
                {editingId === user._id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={editingEmail}
                      onChange={(e) => setEditingEmail(e.target.value)}
                      type="email"
                      autoFocus
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                    />
                    <input
                      value={editingPassword}
                      onChange={(e) => setEditingPassword(e.target.value)}
                      placeholder="Новый пароль (необязательно)"
                      type="password"
                      minLength={6}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                    />
                    <select
                      value={editingRoleId}
                      onChange={(e) => setEditingRoleId(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                    >
                      {roles.map((role) => (
                        <option key={role._id} value={role._id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleSaveEdit(user._id)}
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
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="text-sm font-medium text-slate-900">{user.email}</div>
                      <div className="mt-0.5 text-xs text-slate-500">{user.role.name}</div>
                    </div>
                    <button
                      onClick={() => startEdit(user)}
                      className="text-sm font-medium text-slate-700 hover:underline"
                    >
                      Изменить
                    </button>
                    {currentUser?.id !== user._id && (
                      <button
                        onClick={() => handleDelete(user._id)}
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
