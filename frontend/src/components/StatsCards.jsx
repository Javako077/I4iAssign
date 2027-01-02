import {
  Users,
  Clock,
  CheckCircle2,
  HelpCircle,
  PauseCircle,
  XCircle,
  Copy,
} from 'lucide-react';

const CARD_DEFS = [
  {
    key: 'total',
    label: 'Total Applications',
    icon: Users,
    iconBg: 'bg-blue-50 text-blue-600',
    accent: 'hover:border-blue-300',
    filterParams: {},
  },
  {
    key: 'waitingForReview',
    label: 'Waiting Review',
    icon: Clock,
    iconBg: 'bg-amber-50 text-amber-600',
    accent: 'hover:border-amber-300',
    filterParams: { decision: 'Pending Review' },
  },
  {
    key: 'takeForward',
    label: 'Take Forward',
    icon: CheckCircle2,
    iconBg: 'bg-emerald-50 text-emerald-600',
    accent: 'hover:border-emerald-300',
    filterParams: { decision: 'Take Forward' },
  },
  {
    key: 'askFirst',
    label: 'Ask First',
    icon: HelpCircle,
    iconBg: 'bg-sky-50 text-sky-600',
    accent: 'hover:border-sky-300',
    filterParams: { decision: 'Ask First' },
  },
  {
    key: 'hold',
    label: 'Hold',
    icon: PauseCircle,
    iconBg: 'bg-slate-100 text-slate-600',
    accent: 'hover:border-slate-300',
    filterParams: { decision: 'Hold' },
  },
  {
    key: 'rejected',
    label: 'Rejected',
    icon: XCircle,
    iconBg: 'bg-rose-50 text-rose-600',
    accent: 'hover:border-rose-300',
    filterParams: { decision: 'Reject' },
  },
  {
    key: 'duplicates',
    label: 'Duplicates',
    icon: Copy,
    iconBg: 'bg-orange-50 text-orange-600',
    accent: 'hover:border-orange-300',
    filterParams: { duplicate: 'true' },
  },
];

export default function StatsCards({ stats, onSelectFilter, activeFilterKey }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3.5 sm:gap-4">
      {CARD_DEFS.map((card) => {
        const Icon = card.icon;
        const value = stats?.[card.key] ?? 0;
        const isActive = activeFilterKey === card.key;

        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelectFilter && onSelectFilter(card.key, card.filterParams)}
            className={`text-left rounded-xl border bg-white p-4 transition-all duration-150 ${
              isActive
                ? 'border-blue-500 ring-2 ring-blue-100 shadow-sm'
                : `border-slate-200 hover:shadow-sm ${card.accent}`
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-slate-500 leading-snug">
                {card.label}
              </p>
              <div className={`rounded-lg p-2 shrink-0 ${card.iconBg}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
              {value}
            </p>
          </button>
        );
      })}
    </div>
  );
}
