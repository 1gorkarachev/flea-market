import { Link } from 'react-router-dom';

export function Header() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4">
        <Link
          to="/"
          className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg"
        >
          <img src="/logo-header.svg" alt="" className="h-8 w-8 shrink-0" />
          <span>Flea Market</span>
        </Link>
      </div>
    </header>
  );
}
