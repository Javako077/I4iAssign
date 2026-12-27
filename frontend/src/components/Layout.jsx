import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FilePlus2,
  Clock,
  Copy,
  Menu,
  X,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const NAV_ITEMS = [
  {
    label: 'Dashboard',
    to: '/',
    icon: LayoutDashboard,
    match: (loc) => loc.pathname === '/',
  },
  {
    label: 'All Applications',
    to: '/applications',
    icon: Users,
    match: (loc) =>
      loc.pathname === '/applications' &&
      !loc.search.includes('duplicate=true') &&
      !loc.search.includes('Pending'),
  },
  {
    label: 'Waiting Review',
    to: '/applications?decision=Pending%20Review',
    icon: Clock,
    match: (loc) =>
      loc.pathname === '/applications' && loc.search.includes('Pending'),
  },
  {
    label: 'Duplicates',
    to: '/applications?duplicate=true',
    icon: Copy,
    match: (loc) =>
      loc.pathname === '/applications' && loc.search.includes('duplicate=true'),
  },
  {
    label: 'Add Application',
    to: '/add',
    icon: FilePlus2,
    match: (loc) => loc.pathname === '/add',
  },
];

function SidebarContent({ onNavigate }) {
  const location = useLocation();

  return (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Brand */}
      <div className="flex h-16 items-center gap-3 px-5 border-b border-slate-100">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <Link
            to="/"
            onClick={onNavigate}
            className="text-sm font-bold tracking-tight text-slate-900 block leading-tight"
          >
            Application Sorter
          </Link>
          <span className="text-[11px] font-medium text-blue-600 block">
            AI Recruitment Assistant
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.match(location);
          return (
            <NavLink
              key={item.label}
              to={item.to}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`h-4.5 w-4.5 shrink-0 ${
                  active ? 'text-blue-600' : 'text-slate-400'
                }`}
              />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {/* Responsible AI Note */}
      <div className="p-4 border-t border-slate-100">
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
            Human-in-the-Loop
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            AI extracts facts and quotes evidence only. Every hiring decision is made manually by a reviewer.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        <SidebarContent onNavigate={() => {}} />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 z-10 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Mobile/Compact Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate lg:hidden">
                AI Application Sorter
              </p>
              <p className="hidden lg:block text-xs font-medium text-slate-500">
                Recruitment Review Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/add"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Add Application</span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
