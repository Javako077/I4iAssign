import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Mail,
  Calendar,
  FilePlus2,
  Inbox,
  Trash2,
} from 'lucide-react';
import { DecisionBadge, DuplicateBadge, AiStatusBadge } from './Badges';
import ConfirmDeleteModal from './ConfirmDeleteModal';

function formatShortDate(dateValue) {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getInitials(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || '').join('') || '?';
}

export default function ApplicationTable({
  applications,
  hasFilters,
  onClearFilters,
  onDelete,
}) {
  const [targetToDelete, setTargetToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!targetToDelete || !onDelete) return;
    setDeleting(true);
    try {
      await onDelete(targetToDelete._id);
      setTargetToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  if (!applications || applications.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <Inbox className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-slate-900">
          {hasFilters ? 'No applications match your filters' : 'No applications yet'}
        </h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          {hasFilters
            ? 'Try adjusting your search keywords or clearing your active filters.'
            : 'Paste your first candidate application text to extract details and start reviewing.'}
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          {hasFilters ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Clear filters
            </button>
          ) : (
            <Link
              to="/add"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              <FilePlus2 className="h-4 w-4" />
              Add First Application
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* Desktop Table View */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50/80">
            <tr>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Candidate
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Top Skills
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                AI Status
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Human Decision
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Submitted
              </th>
              <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {applications.map((app) => {
              const displayName = app.candidateName || 'Unnamed Applicant';
              const skills = app.skills || [];
              const extraSkills = Math.max(0, skills.length - 3);

              return (
                <tr
                  key={app._id}
                  className="group hover:bg-blue-50/30 transition-colors"
                >
                  <td className="px-5 py-4 align-top">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                        {getInitials(app.candidateName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/applications/${app._id}`}
                            className="text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors"
                          >
                            {displayName}
                          </Link>
                          {app.isDuplicate && <DuplicateBadge compact />}
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 truncate max-w-[260px]">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          {app.email || 'No email provided'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 align-top">
                    {skills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 max-w-[260px]">
                        {skills.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                        {extraSkills > 0 && (
                          <span className="inline-flex rounded-md bg-slate-50 border border-slate-200 px-1.5 py-0.5 text-xs text-slate-500">
                            +{extraSkills}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 italic">Not extracted</span>
                    )}
                  </td>
                  <td className="px-5 py-4 align-top">
                    <AiStatusBadge status={app.aiAnalysisStatus} />
                  </td>
                  <td className="px-5 py-4 align-top">
                    <DecisionBadge decision={app.reviewDecision} />
                  </td>
                  <td className="px-5 py-4 align-top whitespace-nowrap text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatShortDate(app.createdAt)}
                    </span>
                  </td>
                  <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/applications/${app._id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                      >
                        Review
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => setTargetToDelete(app)}
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          title="Delete application"
                          aria-label={`Delete ${displayName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tablet / Mobile Card View */}
      <div className="lg:hidden divide-y divide-slate-100">
        {applications.map((app) => {
          const displayName = app.candidateName || 'Unnamed Applicant';
          const skills = app.skills || [];

          return (
            <Link
              key={app._id}
              to={`/applications/${app._id}`}
              className="block p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                    {getInitials(app.candidateName)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {displayName}
                    </h3>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {app.email || 'No email provided'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0 mt-1" />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <DecisionBadge decision={app.reviewDecision} />
                <AiStatusBadge status={app.aiAnalysisStatus} />
                {app.isDuplicate && <DuplicateBadge compact />}
              </div>

              {skills.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {skills.slice(0, 4).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                    >
                      {skill}
                    </span>
                  ))}
                  {skills.length > 4 && (
                    <span className="text-[11px] text-slate-400 self-center">
                      +{skills.length - 4} more
                    </span>
                  )}
                </div>
              )}

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <p className="text-[11px] text-slate-400">
                  Submitted {formatShortDate(app.createdAt)}
                </p>
                {onDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setTargetToDelete(app);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition-colors"
                    aria-label={`Delete ${displayName}`}
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      <ConfirmDeleteModal
        open={Boolean(targetToDelete)}
        candidateName={targetToDelete?.candidateName || targetToDelete?.email}
        deleting={deleting}
        onCancel={() => setTargetToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
