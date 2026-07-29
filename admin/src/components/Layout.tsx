import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Permission } from '../types';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
  }`;

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const permissions = user?.role.permissions ?? [];

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4">
        <div className="mb-8 px-2 text-lg font-semibold text-slate-900">Админка витрины</div>
        <nav className="flex flex-1 flex-col gap-1">
          {permissions.includes(Permission.Products) && (
            <NavLink to="/products" className={navLinkClass}>
              Товары
            </NavLink>
          )}
          {permissions.includes(Permission.Categories) && (
            <NavLink to="/categories" className={navLinkClass}>
              Категории
            </NavLink>
          )}
          {permissions.includes(Permission.Brands) && (
            <NavLink to="/brands" className={navLinkClass}>
              Бренды
            </NavLink>
          )}
          {permissions.includes(Permission.Orders) && (
            <NavLink to="/orders" className={navLinkClass}>
              Заказы
            </NavLink>
          )}
          {permissions.includes(Permission.Users) && (
            <NavLink to="/users" className={navLinkClass}>
              Пользователи
            </NavLink>
          )}
          {permissions.includes(Permission.Users) && (
            <NavLink to="/roles" className={navLinkClass}>
              Роли
            </NavLink>
          )}
          <NavLink to="/profile" className={navLinkClass}>
            Профиль
          </NavLink>
        </nav>
        <div className="mt-4 border-t border-slate-200 pt-4">
          <div className="mb-2 truncate px-2 text-xs text-slate-500">{user?.email}</div>
          <button
            onClick={handleLogout}
            className="w-full rounded-lg px-4 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Выйти
          </button>
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
