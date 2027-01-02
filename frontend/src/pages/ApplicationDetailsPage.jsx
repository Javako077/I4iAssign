import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  HelpCircle,
  PauseCircle,
  XCircle,
  AlertTriangle,
  Copy,
  FileText,
  ListChecks,
  Loader2,
  Quote,
  ShieldCheck,
  Calendar,
  ArrowRight,
  ClipboardCheck,
  Clipboard,
  Trash2,
} from 'lucide-react';
import {
  fetchApplicationById,
  updateApplicationDecision,
  retryApplicationAnalysis,
  matchJobRequirements,
  deleteApplication,
  getApiErrorMessage,
} from '../api/applicationsApi';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import {
  DecisionBadge,
  DuplicateBadge,
  AiStatusBadge,
  MatchStatusBadge,
} from '../components/Badges';
import CandidateSummaryCard from '../components/CandidateSummaryCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';

const SAMPLE_REQUIREMENTS = `2+ years of experience with React
Experience building REST APIs with Node.js and Express
Experience with MongoDB
Hands-on experience with GraphQL or Kubernetes
Clear start date or notice period availability`;

const DECISION_OPTIONS = [
  {
    value: 'Take Forward',
    description: 'Advance candidate to next human review stage',
    icon: CheckCircle2,
    activeClass: 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-100',
    idleClass: 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50',
  },
  {
    value: 'Ask First',
    description: 'Request clarification or missing details before deciding',
    icon: HelpCircle,
    activeClass: 'border-blue-500 bg-blue-50 text-blue-800 ring-2 ring-blue-100',
    idleClass: 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/50',
  },
  {
    value: 'Hold',
    description: 'Keep on file without advancing right now',
    icon: PauseCircle,
    activeClass: 'border-slate-600 bg-slate-100 text-slate-900 ring-2 ring-slate-200',
    idleClass: 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50',
  },
  {
    value: 'Reject',
    description: 'Manually mark as not moving forward for this role',
    icon: XCircle,
    activeClass: 'border-rose-500 bg-rose-50 text-rose-800 ring-2 ring-rose-100',
    idleClass: 'border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:bg-rose-50/50',
  },
];

function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function ApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [application, setApplication] = useState(null);
  const [relatedDuplicates, setRelatedDuplicates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [decisionLoading, setDecisionLoading] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [requirementsText, setRequirementsText] = useState('');
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchApplicationById(id)
      .then((data) => {
        if (cancelled) return;
        setApplication(data.application);
        setRelatedDuplicates(data.relatedDuplicates || []);
        setRequirementsText(data.application.jobRequirements || '');
        setError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, 'Failed to load application details.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDecision = async (decision) => {
    if (!application) return;
    setDecisionLoading(decision);
    try {
      const data = await updateApplicationDecision(application._id, decision);
      setApplication(data.application);
      toast.success(`Review decision saved: ${decision}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update decision.'));
    } finally {
      setDecisionLoading('');
    }
  };

  const handleRetryAnalysis = async () => {
    if (!application) return;
    setAnalyzing(true);
    try {
      const data = await retryApplicationAnalysis(application._id);
      setApplication(data.application);
      // Reload related duplicates in case AI extracted/updated email
      const refreshed = await fetchApplicationById(application._id);
      setApplication(refreshed.application);
      setRelatedDuplicates(refreshed.relatedDuplicates || []);
      toast.success('AI analysis completed successfully.');
    } catch (err) {
      const fallbackApp = err?.response?.data?.application;
      if (fallbackApp) setApplication(fallbackApp);
      toast.warning(
        getApiErrorMessage(
          err,
          'AI analysis is currently unavailable. Please try again later.'
        )
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleMatchRequirements = async (e) => {
    e.preventDefault();
    setMatchError('');

    const trimmed = requirementsText.trim();
    if (!trimmed) {
      setMatchError('Please enter at least one job requirement (one per line).');
      return;
    }

    setMatching(true);
    try {
      const data = await matchJobRequirements(application._id, trimmed);
      setApplication(data.application);
      toast.success('Requirement matching completed.');
    } catch (err) {
      const fallbackApp = err?.response?.data?.application;
      if (fallbackApp) setApplication(fallbackApp);
      const msg = getApiErrorMessage(
        err,
        'Requirement matching is currently unavailable. Please try again later.'
      );
      setMatchError(msg);
      toast.warning(msg);
    } finally {
      setMatching(false);
    }
  };

  const handleDeleteApplication = async () => {
    if (!application) return;
    setDeleting(true);
    try {
      await deleteApplication(application._id);
      toast.success('Application deleted successfully.');
      navigate('/applications', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete application.'));
      setDeleting(false);
    }
  };

  const handleCopyOriginalText = async () => {
    if (!application?.originalText) return;
    try {
      await navigator.clipboard.writeText(application.originalText);
      setCopiedText(true);
      toast.info('Original application text copied.', 2000);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      toast.error('Unable to copy text in this browser.');
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white py-20">
        <LoadingSpinner label="Loading application details..." size="lg" />
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="max-w-xl mx-auto rounded-xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
        <AlertTriangle className="h-8 w-8 text-rose-600 mx-auto" />
        <h2 className="text-base font-bold text-rose-900">
          Application not available
        </h2>
        <p className="text-sm text-rose-700">{error || 'This application could not be found.'}</p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const matches = application.requirementMatches || [];
  const hasAnyDuplicateLink = application.isDuplicate || relatedDuplicates.length > 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div>
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Applications
        </Link>
      </div>

      {/* Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 break-words">
              {application.candidateName || 'Unnamed Applicant'}
            </h1>
            {application.isDuplicate && <DuplicateBadge />}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DecisionBadge decision={application.reviewDecision} />
            <AiStatusBadge status={application.aiAnalysisStatus} />
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 pl-1">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Submitted {formatDateTime(application.createdAt)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRetryAnalysis}
            disabled={analyzing || deleting}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-60 transition-colors"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                {application.aiAnalysisStatus === 'Failed'
                  ? 'Retry AI Analysis'
                  : 'Re-run AI Analysis'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            disabled={analyzing || deleting}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-600 hover:border-rose-300 hover:bg-rose-50 disabled:opacity-60 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* AI Failure Banner */}
      {application.aiAnalysisStatus === 'Failed' && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                AI analysis is currently unavailable
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                {application.aiAnalysisError ||
                  'The original application text is safely saved. Retry analysis whenever Gemini is available.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRetryAnalysis}
            disabled={analyzing}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
            Retry Now
          </button>
        </div>
      )}

      {/* Duplicate Warning Banner */}
      {hasAnyDuplicateLink && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 flex items-start gap-3">
          <Copy className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-orange-900">
                {application.isDuplicate
                  ? 'Duplicate Application Warning'
                  : 'Additional Submission Found for This Email'}
              </p>
              {application.isDuplicate && <DuplicateBadge compact />}
            </div>
            <p className="text-xs text-orange-800 leading-relaxed">
              Multiple applications share the normalized email{' '}
              <strong>{application.normalizedEmail}</strong>. Both records are kept saved and are never automatically deleted or rejected.
            </p>
            {relatedDuplicates.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-0.5">
                {relatedDuplicates.map((other) => (
                  <Link
                    key={other._id}
                    to={`/applications/${other._id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-white px-3 py-1.5 text-xs font-medium text-orange-900 hover:bg-orange-100 transition-colors"
                  >
                    <span>
                      {other.candidateName || 'Unnamed'} •{' '}
                      {new Date(other.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      ({other.reviewDecision})
                    </span>
                    <ArrowRight className="h-3 w-3 shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Human Review Decision Section */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              Human Review Decision
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select the final decision manually. AI never automatically shortlists, holds, or rejects applicants.
            </p>
          </div>
          {application.reviewedAt && (
            <span className="text-xs text-slate-400">
              Updated {formatDateTime(application.reviewedAt)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {DECISION_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = application.reviewDecision === opt.value;
            const isUpdating = decisionLoading === opt.value;

            return (
              <button
                key={opt.value}
                type="button"
                disabled={Boolean(decisionLoading)}
                onClick={() => handleDecision(opt.value)}
                className={`rounded-xl border p-4 text-left transition-all disabled:opacity-60 ${
                  isSelected ? opt.activeClass : opt.idleClass
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold">
                    {isUpdating ? (
                      <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    ) : (
                      <Icon className="h-4.5 w-4.5" />
                    )}
                    {opt.value}
                  </span>
                  {isSelected && (
                    <span className="text-[11px] font-semibold uppercase tracking-wide">
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs opacity-80 leading-relaxed">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Candidate Information Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <h2 className="text-base font-bold text-slate-900">
          Candidate Information & Extracted Summary
        </h2>
        <CandidateSummaryCard application={application} />
      </div>

      {/* Role Requirement Matching */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ListChecks className="h-5 w-5 text-blue-600" />
              Role Requirement Matching
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter one job requirement per line. Every &ldquo;Met&rdquo; result is verified against the original text for exact verbatim evidence.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRequirementsText(SAMPLE_REQUIREMENTS);
              setMatchError('');
            }}
            className="shrink-0 self-start sm:self-auto rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-colors"
          >
            Load Sample Requirements
          </button>
        </div>

        <form onSubmit={handleMatchRequirements} className="space-y-3">
          <textarea
            rows={5}
            value={requirementsText}
            onChange={(e) => {
              setRequirementsText(e.target.value);
              if (matchError) setMatchError('');
            }}
            placeholder={`Example:\n2+ years of experience with React\nExperience with Node.js and Express\nMongoDB database experience`}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 resize-y"
            disabled={matching}
          />

          {matchError && (
            <div
              role="alert"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-800"
            >
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{matchError}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              {application.requirementMatchedAt
                ? `Last checked ${formatDateTime(application.requirementMatchedAt)}`
                : 'Not matched yet'}
            </span>
            <button
              type="submit"
              disabled={matching || !requirementsText.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              {matching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking Evidence...
                </>
              ) : (
                <>
                  <ListChecks className="h-4 w-4" />
                  Match Requirements
                </>
              )}
            </button>
          </div>
        </form>

        {/* Results */}
        {matches.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Matching Results ({matches.length})
            </h3>
            <div className="space-y-3">
              {matches.map((item, idx) => (
                <div
                  key={`${idx}-${item.requirement}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {item.requirement}
                    </p>
                    <MatchStatusBadge status={item.status} />
                  </div>

                  {item.evidence ? (
                    <blockquote className="rounded-lg border-l-4 border-blue-400 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 shadow-xs">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-blue-700 mb-1">
                        <Quote className="h-3 w-3" />
                        Exact Quote from Application
                      </span>
                      &ldquo;{item.evidence}&rdquo;
                    </blockquote>
                  ) : (
                    <p className="text-xs text-slate-500 italic">
                      {item.note || 'No supporting evidence found in the original application text.'}
                    </p>
                  )}

                  {item.evidence && item.note && (
                    <p className="text-xs text-slate-500">{item.note}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Original Application Text */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="h-5 w-5 text-slate-500" />
            Original Application Text
          </h2>
          <button
            type="button"
            onClick={handleCopyOriginalText}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            {copiedText ? (
              <>
                <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Clipboard className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
        <pre className="whitespace-pre-wrap break-words rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 font-sans max-h-[520px] overflow-y-auto">
          {application.originalText}
        </pre>
      </div>

      <ConfirmDeleteModal
        open={showDeleteModal}
        candidateName={application.candidateName || application.email}
        deleting={deleting}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteApplication}
      />
    </div>
  );
}
