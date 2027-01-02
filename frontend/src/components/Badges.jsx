import {
  CheckCircle2,
  Clock,
  HelpCircle,
  PauseCircle,
  Copy,
  Sparkles,
  AlertTriangle,
  XCircle,
} from 'lucide-react';

export function DecisionBadge({ decision }) {
  const map = {
    'Take Forward': {
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: CheckCircle2,
    },
    'Ask First': {
      cls: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: HelpCircle,
    },
    Hold: {
      cls: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: PauseCircle,
    },
    Reject: {
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: XCircle,
    },
    'Pending Review': {
      cls: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: Clock,
    },
  };

  const config = map[decision] || map['Pending Review'];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${config.cls}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {decision || 'Pending Review'}
    </span>
  );
}

export function DuplicateBadge({ compact = false }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-700 whitespace-nowrap"
      title="Another application exists with the same normalized email address"
    >
      <Copy className="h-3 w-3 shrink-0" />
      {compact ? 'Duplicate' : 'Duplicate Email'}
    </span>
  );
}

export function AiStatusBadge({ status }) {
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 whitespace-nowrap">
        <Sparkles className="h-3 w-3 shrink-0" />
        AI Analyzed
      </span>
    );
  }

  if (status === 'Failed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 whitespace-nowrap">
        <AlertTriangle className="h-3 w-3 shrink-0" />
        AI Unavailable
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Clock className="h-3 w-3 shrink-0" />
      Pending AI
    </span>
  );
}

export function MatchStatusBadge({ status }) {
  const map = {
    Met: {
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: CheckCircle2,
    },
    'Not Found': {
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: XCircle,
    },
    Unclear: {
      cls: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: HelpCircle,
    },
  };

  const config = map[status] || map.Unclear;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${config.cls}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {status}
    </span>
  );
}
