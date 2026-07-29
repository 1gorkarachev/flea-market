import { Link } from 'react-router-dom';
import { useCart } from '../lib/cart';

export function Header() {
  const { totalCount } = useCart();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-4">
        <Link
          to="/"
          className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg"
        >
          <img src="/logo-header.svg" alt="" className="h-8 w-8 shrink-0" />
          <span>Flea Market</span>
        </Link>
        <Link to="/cart" className="relative rounded-lg p-2 text-slate-700 hover:bg-slate-100">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-6 w-6"
          >
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
          {totalCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1 text-[11px] font-semibold text-white">
              {totalCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
