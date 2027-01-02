import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  RefreshCw,
  Filter,
  AlertCircle,
  X,
  ArrowRight,
  FilePlus2,
} from 'lucide-react';
import {
  fetchApplications,
  deleteApplication,
  getApiErrorMessage,
} from '../api/applicationsApi';
import StatsCards from '../components/StatsCards';
import ApplicationTable from '../components/ApplicationTable';
import { DashboardSkeleton } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';

const INITIAL_STATS = {
  total: 0,
  waitingForReview: 0,
  takeForward: 0,
  askFirst: 0,
  hold: 0,
  rejected: 0,
  duplicates: 0,
  aiFailed: 0,
};

export default function DashboardPage() {
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [decision, setDecision] = useState('all');
  const [duplicate, setDuplicate] = useState('all');
  const [aiStatus, setAiStatus] = useState('all');
  const [activeCard, setActiveCard] = useState('total');

  // Debounce search typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadData = useCallback(
    async ({ isManualRefresh = false } = {}) => {
      if (isManualRefresh) {
        setRefreshing(true);
      }
      setError('');

      try {
        const params = {};
        if (search) params.search = search;
        if (decision !== 'all') params.decision = decision;
        if (duplicate !== 'all') params.duplicate = duplicate;
        if (aiStatus !== 'all') params.aiStatus = aiStatus;

        const data = await fetchApplications(params);
        setApplications(data.applications || []);
        setStats(data.stats || INITIAL_STATS);

        if (isManualRefresh) {
          toast.info('Dashboard refreshed.', 2500);
        }
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Failed to load dashboard data.');
        setError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, decision, duplicate, aiStatus, toast]
  );

  useEffect(() => {
    let cancelled = false;

    const params = {};
    if (search) params.search = search;
    if (decision !== 'all') params.decision = decision;
    if (duplicate !== 'all') params.duplicate = duplicate;
    if (aiStatus !== 'all') params.aiStatus = aiStatus;

    fetchApplications(params)
      .then((data) => {
        if (cancelled) return;
        setApplications(data.applications || []);
        setStats(data.stats || INITIAL_STATS);
        setError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [search, decision, duplicate, aiStatus]);

  const handleCardFilter = (cardKey, filterParams) => {
    setActiveCard(cardKey);
    setDecision(filterParams.decision || 'all');
    setDuplicate(filterParams.duplicate || 'all');
    setAiStatus('all');
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setSearch('');
    setDecision('all');
    setDuplicate('all');
    setAiStatus('all');
    setActiveCard('total');
  };

  const hasFilters = Boolean(
    search || decision !== 'all' || duplicate !== 'all' || aiStatus !== 'all'
  );

  const handleDelete = async (id) => {
    try {
      await deleteApplication(id);
      toast.success('Application deleted successfully.');
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete application.'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track incoming candidate applications, AI extraction status, duplicates, and human review decisions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadData({ isManualRefresh: true })}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/add"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors sm:hidden"
          >
            <FilePlus2 className="h-4 w-4" />
            Add
          </Link>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-rose-900">
                Could not load applications
              </p>
              <p className="text-sm text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadData()}
            className="shrink-0 inline-flex items-center justify-center rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-100 transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* Stats Cards */}
          <StatsCards
            stats={stats}
            onSelectFilter={handleCardFilter}
            activeFilterKey={activeCard}
          />

          {/* AI Unavailable notice if any exist */}
          {stats.aiFailed > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-sm text-amber-900">
                <AlertCircle className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>{stats.aiFailed}</strong>{' '}
                  {stats.aiFailed === 1 ? 'application has' : 'applications have'} pending AI analysis because Gemini was unavailable when submitted.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAiStatus('Failed');
                  setDecision('all');
                  setDuplicate('all');
                  setActiveCard('');
                }}
                className="shrink-0 text-xs font-semibold text-amber-800 hover:text-amber-950 underline underline-offset-2"
              >
                Show affected applications
              </button>
            </div>
          )}

          {/* Filter Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by candidate name, email, skill, or text..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hidden sm:flex">
                  <Filter className="h-3.5 w-3.5" />
                </div>

                <select
                  value={decision}
                  onChange={(e) => {
                    setDecision(e.target.value);
                    setActiveCard('');
                  }}
                  aria-label="Filter by decision"
                  className="flex-1 sm:flex-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <option value="all">All Decisions</option>
                  <option value="Pending Review">Waiting Review</option>
                  <option value="Take Forward">Take Forward</option>
                  <option value="Ask First">Ask First</option>
                  <option value="Hold">Hold</option>
                  <option value="Reject">Reject</option>
                </select>

                <select
                  value={duplicate}
                  onChange={(e) => {
                    setDuplicate(e.target.value);
                    setActiveCard('');
                  }}
                  aria-label="Filter by duplicate status"
                  className="flex-1 sm:flex-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <option value="all">All Entries</option>
                  <option value="true">Duplicates Only</option>
                  <option value="false">Unique Only</option>
                </select>

                <select
                  value={aiStatus}
                  onChange={(e) => {
                    setAiStatus(e.target.value);
                    setActiveCard('');
                  }}
                  aria-label="Filter by AI status"
                  className="flex-1 sm:flex-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <option value="all">Any AI Status</option>
                  <option value="Completed">AI Analyzed</option>
                  <option value="Failed">AI Unavailable</option>
                  <option value="Pending">Pending AI</option>
                </select>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
              <p>
                Showing <span className="font-semibold text-slate-800">{applications.length}</span>{' '}
                {applications.length === 1 ? 'application' : 'applications'}
                {hasFilters ? ' matching current filters' : ''}
              </p>
              <Link
                to="/applications"
                className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700"
              >
                Open full list
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Applications Table */}
          <ApplicationTable
            applications={applications}
            hasFilters={hasFilters}
            onClearFilters={handleClearFilters}
            onDelete={handleDelete}
          />
        </>
      )}
    </div>
  );
}
