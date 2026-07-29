import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Профиль</h1>
      <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <dl className="space-y-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">Email</dt>
            <dd className="text-sm text-slate-900">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">Роль</dt>
            <dd className="text-sm text-slate-900">{user?.role.name}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">ID пользователя</dt>
            <dd className="text-sm text-slate-900">{user?.id}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
