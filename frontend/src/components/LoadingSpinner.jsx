import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...', size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-slate-500">
      <Loader2 className={`${iconSize} animate-spin text-blue-600`} />
      {label ? <p className="text-sm font-medium">{label}</p> : null}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-20 rounded bg-slate-200" />
              <div className="h-8 w-8 rounded-lg bg-slate-100" />
            </div>
            <div className="h-7 w-12 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="h-10 w-full rounded-lg bg-slate-100" />
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-14 w-full rounded-lg bg-slate-50 border border-slate-100" />
        ))}
      </div>
    </div>
  );
}
