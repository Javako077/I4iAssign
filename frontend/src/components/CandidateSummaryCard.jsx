import {
  User,
  Mail,
  Clock,
  Globe,
  ExternalLink,
  Sparkles,
  Wrench,
} from 'lucide-react';

function GitHubIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function LinkedInIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function LinkGroup({ title, urls, icon: Icon }) {
  if (!urls || urls.length === 0) {
    return (
      <div className="flex items-start gap-2.5 text-sm">
        <Icon className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
        <div>
          <p className="text-xs font-medium text-slate-500">{title}</p>
          <p className="text-xs text-slate-400 italic mt-0.5">Not provided</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 text-sm">
      <Icon className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-500">{title}</p>
        <ul className="mt-0.5 space-y-1">
          {urls.map((url) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline break-all"
              >
                {url}
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function CandidateSummaryCard({ application }) {
  const skills = application.skills || [];
  const links = application.links || {};

  return (
    <div className="space-y-5">
      {/* Core Info Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <User className="h-3.5 w-3.5 text-slate-400" />
            Full Name
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {application.candidateName || (
              <span className="text-slate-400 font-normal italic">Not found</span>
            )}
          </p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Mail className="h-3.5 w-3.5 text-slate-400" />
            Email Address
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900 break-all">
            {application.email || (
              <span className="text-slate-400 font-normal italic">Not found</span>
            )}
          </p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            Availability
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {application.availability || (
              <span className="text-slate-400 font-normal italic">Not mentioned</span>
            )}
          </p>
        </div>
      </div>

      {/* AI Summary */}
      <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-700">
          <Sparkles className="h-3.5 w-3.5" />
          AI Summary
        </p>
        {application.aiSummary ? (
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
            {application.aiSummary}
          </p>
        ) : (
          <p className="mt-1.5 text-sm text-slate-500 italic">
            No summary available yet.
          </p>
        )}
      </div>

      {/* Skills */}
      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          <Wrench className="h-3.5 w-3.5" />
          Extracted Skills ({skills.length})
        </p>
        {skills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">No skills extracted from this text.</p>
        )}
      </div>

      {/* Links */}
      <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
        <LinkGroup title="Portfolio" urls={links.portfolio} icon={Globe} />
        <LinkGroup title="GitHub" urls={links.github} icon={GitHubIcon} />
        <LinkGroup title="LinkedIn" urls={links.linkedin} icon={LinkedInIcon} />
      </div>
    </div>
  );
}
