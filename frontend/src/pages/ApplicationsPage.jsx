import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RefreshCw, AlertCircle, X } from 'lucide-react';
import {
  fetchApplications,
  deleteApplication,
  getApiErrorMessage,
} from '../api/applicationsApi';
import ApplicationTable from '../components/ApplicationTable';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';

export default function ApplicationsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const decisionParam = searchParams.get('decision') || 'all';
  const duplicateParam = searchParams.get('duplicate') || 'all';
  const aiStatusParam = searchParams.get('aiStatus') || 'all';
  const sortParam = searchParams.get('sort') || 'newest';
  const searchParam = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(searchParam);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Update URL search query with slight debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (searchInput.trim()) {
        next.set('search', searchInput.trim());
      } else {
        next.delete('search');
      }
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: true });
      }
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value && value !== 'all') {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort: sortParam };
      if (searchParam) params.search = searchParam;
      if (decisionParam !== 'all') params.decision = decisionParam;
      if (duplicateParam !== 'all') params.duplicate = duplicateParam;
      if (aiStatusParam !== 'all') params.aiStatus = aiStatusParam;

      const data = await fetchApplications(params);
      setApplications(data.applications || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch applications.'));
    } finally {
      setLoading(false);
    }
  }, [searchParam, decisionParam, duplicateParam, aiStatusParam, sortParam]);

  useEffect(() => {
    let cancelled = false;

    const params = { sort: sortParam };
    if (searchParam) params.search = searchParam;
    if (decisionParam !== 'all') params.decision = decisionParam;
    if (duplicateParam !== 'all') params.duplicate = duplicateParam;
    if (aiStatusParam !== 'all') params.aiStatus = aiStatusParam;

    fetchApplications(params)
      .then((data) => {
        if (cancelled) return;
        setApplications(data.applications || []);
        setError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, 'Failed to fetch applications.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchParam, decisionParam, duplicateParam, aiStatusParam, sortParam]);

  const hasFilters = Boolean(
    searchParam ||
      decisionParam !== 'all' ||
      duplicateParam !== 'all' ||
      aiStatusParam !== 'all'
  );

  let pageTitle = 'All Applications';
  let pageSubtitle = 'Search, filter, and open any candidate application for full review.';
  if (duplicateParam === 'true') {
    pageTitle = 'Duplicate Applications';
    pageSubtitle = 'Applications flagged with matching normalized email addresses. None are auto-deleted or rejected.';
  } else if (decisionParam === 'Pending Review') {
    pageTitle = 'Waiting for Review';
    pageSubtitle = 'Applications that still need a manual decision from a human reviewer.';
  }

  const handleDelete = async (id) => {
    try {
      await deleteApplication(id);
      toast.success('Application deleted successfully.');
      await loadApplications();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete application.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{pageSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={loadApplications}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, skills, or text..."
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

          <select
            value={decisionParam}
            onChange={(e) => updateParam('decision', e.target.value)}
            aria-label="Filter by review decision"
            className="lg:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">All Decisions</option>
            <option value="Pending Review">Waiting Review</option>
            <option value="Take Forward">Take Forward</option>
            <option value="Ask First">Ask First</option>
            <option value="Hold">Hold</option>
            <option value="Reject">Reject</option>
          </select>

          <select
            value={duplicateParam}
            onChange={(e) => updateParam('duplicate', e.target.value)}
            aria-label="Filter by duplicate status"
            className="lg:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">All Entries</option>
            <option value="true">Duplicates Only</option>
            <option value="false">Unique Only</option>
          </select>

          <select
            value={aiStatusParam}
            onChange={(e) => updateParam('aiStatus', e.target.value)}
            aria-label="Filter by AI status"
            className="lg:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">Any AI Status</option>
            <option value="Completed">AI Analyzed</option>
            <option value="Failed">AI Unavailable</option>
            <option value="Pending">Pending AI</option>
          </select>

          <select
            value={sortParam}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort applications"
            className="lg:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Error loading applications</p>
            <p className="mt-0.5">{error}</p>
          </div>
          <button
            type="button"
            onClick={loadApplications}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12">
          <LoadingSpinner label="Loading applications..." />
        </div>
      ) : (
        <ApplicationTable
          applications={applications}
          hasFilters={hasFilters}
          onClearFilters={clearFilters}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
