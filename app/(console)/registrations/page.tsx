import Link from 'next/link';
import { adminFetch, AdminRequest } from '@/lib/api';
import { STATUS_META, errorMessage, timeAgo, tint } from '@/lib/meta';
import LoadError from '@/components/LoadError';
import Pagination from '@/components/Pagination';
import AutoRefresh from '@/components/AutoRefresh';
import Filters from '../requests/Filters';

type RequestList = {
  requests: AdminRequest[];
  total: number;
  page: number;
  pages: number;
};

const INDIGO = '#4F46E5';

/**
 * Company registration requests from the app (Pvt Ltd, LLP, OPC, …).
 * They are ordinary requests underneath, so each card opens the usual
 * request page for status, notes and assigning.
 */
export default async function RegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;

  const query = new URLSearchParams({ kind: 'registration' });
  if (params.status) query.set('status', params.status);
  if (params.assignedTo) query.set('assignedTo', params.assignedTo);
  if (params.q) query.set('q', params.q);
  if (params.page) query.set('page', params.page);

  let data: RequestList | null = null;
  let error: string | null = null;

  try {
    data = await adminFetch<RequestList>(`/admin/requests?${query.toString()}`);
  } catch (err) {
    error = errorMessage(err);
  }

  // Paging links carry the filters, but not the fixed kind
  const pageQuery = new URLSearchParams(query);
  pageQuery.delete('kind');

  const filtered = !!(params.status || params.assignedTo || params.q);

  return (
    <div className="space-y-5">
      <AutoRefresh />

      <header className="rise">
        <h1 className="t-display">Company Registrations</h1>
        <p className="t-body mt-1.5">
          {data
            ? `${data.total} ${data.total === 1 ? 'request' : 'requests'} · Pvt Ltd, LLP, OPC and more`
            : 'Loading…'}
        </p>
      </header>

      <div className="rise" style={{ animationDelay: '0.05s' }}>
        <Filters current={params} path="/registrations" showTypes={false} />
      </div>

      {error && <LoadError message={error} />}

      {data && data.requests.length === 0 && (
        <div className="card p-12 text-center">
          <p className="t-body">
            {filtered
              ? 'Nothing matches those filters'
              : 'No registration requests yet. They appear here when someone sends one from the app.'}
          </p>
          {filtered && (
            <Link
              href="/registrations"
              className="inline-block mt-3 text-[13px] font-semibold"
              style={{ color: 'var(--brand)' }}
            >
              Clear filters
            </Link>
          )}
        </div>
      )}

      <div className="space-y-2.5">
        {data?.requests.map((r, i) => (
          <div
            key={r.id}
            className="rise"
            style={{ animationDelay: `${0.08 + Math.min(i, 8) * 0.03}s` }}
          >
            <RegistrationCard request={r} />
          </div>
        ))}
      </div>

      {data && (
        <Pagination
          path="/registrations"
          query={pageQuery}
          page={data.page}
          pages={data.pages}
        />
      )}
    </div>
  );
}

/** A details value as text, or null when it's missing */
function text(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return Array.isArray(value) ? value.join(', ') : String(value);
}

function RegistrationCard({ request: r }: { request: AdminRequest }) {
  const status = STATUS_META[r.status] || STATUS_META.new;
  const d = r.details || {};

  const companyType = text(d.companyType) || 'Company registration';
  const proposedName = text(d.proposedName) || r.title || r.name;
  const secondChoice = text(d.secondChoice);
  const place = [text(d.officeCity), text(d.state)].filter(Boolean).join(', ');

  const directors = text(d.directors);
  const partners = text(d.partners);
  const people = directors
    ? `${directors} director${directors === '1' ? '' : 's'}`
    : partners
      ? `${partners} partner${partners === '1' ? '' : 's'}`
      : null;

  const facts = [
    place && { icon: '📍', text: place },
    people && { icon: '👥', text: people },
    text(d.officePremises) && {
      icon: '🏠',
      text: `Office: ${text(d.officePremises)}`,
    },
    text(d.digitalSignatures) && {
      icon: '✍️',
      text: `DSC: ${text(d.digitalSignatures)}`,
    },
    text(d.capital) && { icon: '💰', text: `Capital: ${text(d.capital)}` },
  ].filter(Boolean) as { icon: string; text: string }[];

  const alsoNeed = Array.isArray(d.alsoNeed) ? (d.alsoNeed as string[]) : [];

  const isClosed = r.status === 'closed';
  const isNew = r.status === 'new';

  return (
    <Link
      href={`/requests/${r.id}`}
      className="card card-hover card-lift block p-4 relative overflow-hidden"
      style={{
        opacity: isClosed ? 0.62 : 1,
        borderColor: isNew ? tint(status.color, 20) : 'var(--line)',
      }}
    >
      <span
        className="absolute inset-y-0 left-0 w-[3px]"
        style={{ background: INDIGO, opacity: isClosed ? 0.4 : 0.8 }}
      />

      <div className="pl-2">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span
              className="text-[10px] font-semibold uppercase px-2 py-1 rounded-md"
              style={{
                color: INDIGO,
                background: tint(INDIGO, 10),
                letterSpacing: '0.06em',
              }}
            >
              🏢 {companyType}
            </span>

            {r.assigned_to && (
              <span
                className="text-[10.5px] font-medium px-2 py-1 rounded-md"
                style={{
                  color: 'var(--text-muted)',
                  background: 'var(--surface-hover)',
                }}
              >
                {r.assigned_to}
              </span>
            )}
          </div>

          <span
            className="shrink-0 flex items-center gap-1.5 text-[10px] font-semibold uppercase px-2 py-1 rounded-md"
            style={{
              color: status.color,
              background: status.bg,
              letterSpacing: '0.06em',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: status.color }}
            />
            {status.label}
          </span>
        </div>

        <h3 className="t-title break-words">{proposedName}</h3>
        {secondChoice && (
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-faint)' }}>
            or {secondChoice}
          </p>
        )}

        {r.description && (
          <p
            className="text-[13px] mt-1.5 line-clamp-2"
            style={{ color: 'var(--text-muted)' }}
          >
            {r.description}
          </p>
        )}

        {facts.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {facts.map((f) => (
              <span
                key={f.text}
                className="text-[11.5px] font-medium px-2 py-1 rounded-md"
                style={{
                  color: 'var(--text-muted)',
                  background: 'var(--surface-hover)',
                }}
              >
                {f.icon} {f.text}
              </span>
            ))}
          </div>
        )}

        {alsoNeed.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="t-label" style={{ fontSize: 9.5 }}>
              Also needs
            </span>
            {alsoNeed.map((a) => (
              <span
                key={a}
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                style={{ color: INDIGO, background: tint(INDIGO, 9) }}
              >
                {a}
              </span>
            ))}
          </div>
        )}

        <div
          className="flex items-center gap-x-3 gap-y-1 mt-3 pt-3 text-[12px] border-t min-w-0"
          style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}
        >
          <span
            className="font-medium truncate min-w-0"
            style={{ color: 'var(--text-muted)' }}
          >
            {r.name}
          </span>
          <span className="t-num shrink-0 hidden min-[380px]:inline">
            {r.phone}
          </span>
          <span className="ml-auto shrink-0">{timeAgo(r.created_at)}</span>
        </div>
      </div>
    </Link>
  );
}
