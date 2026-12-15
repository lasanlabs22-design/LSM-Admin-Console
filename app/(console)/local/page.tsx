import { adminFetch } from '@/lib/api';
import LoadError from '@/components/LoadError';
import StatCard from '@/components/StatCard';
import { errorMessage } from '@/lib/meta';
import AddBusiness from './AddBusiness';
import BusinessCard from './BusinessCard';
import { CATEGORIES, type LocalBusiness, type LocalStats } from './types';

export default async function LocalPage() {
  let businesses: LocalBusiness[] = [];
  let stats: LocalStats | null = null;
  let error: string | null = null;

  try {
    const data = await adminFetch<{
      businesses: LocalBusiness[];
      stats: LocalStats;
    }>('/admin/local');
    businesses = data.businesses || [];
    stats = data.stats;
  } catch (err) {
    error = errorMessage(err);
  }

  // Oldest first, so none sit forever
  const waiting = businesses
    .filter((b) => b.status === 'pending')
    .sort((a, b) => a.updated_at.localeCompare(b.updated_at));
  const decided = businesses.filter((b) => b.status !== 'pending');

  return (
    <div className="space-y-6">
      <header className="rise flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="t-display">Local</h1>
          <p className="t-body mt-1.5">
            Businesses customers find in the app&apos;s Local tab. When an owner
            lists or changes theirs, it waits here until you approve it.
          </p>
        </div>
        <AddBusiness />
      </header>

      {stats && (
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 rise"
          style={{ animationDelay: '0.05s' }}
        >
          <StatCard
            label="Waiting for review"
            value={stats.pending}
            accent="var(--warn)"
            urgent={stats.pending > 0}
          />
          <StatCard label="Live in app" value={stats.live} accent="var(--good)" />
          <StatCard
            label="Categories filled"
            value={stats.categories}
            accent="var(--brand)"
            sub={`of ${CATEGORIES.length}`}
          />
          <StatCard label="All listings" value={stats.total} accent="var(--accent)" />
        </div>
      )}

      {error && <LoadError message={error} />}

      {!error && businesses.length === 0 && (
        <div className="card p-12 text-center rise">
          <p className="t-body">No businesses yet</p>
          <p className="t-meta mt-1.5">
            Add one with <b>+ Add business</b> and it appears in the app
          </p>
        </div>
      )}

      <Group label="Waiting for review" list={waiting} warn />
      {CATEGORIES.map((c) => (
        <Group
          key={c.id}
          label={c.label}
          list={decided.filter((b) => b.category === c.id)}
        />
      ))}
    </div>
  );
}

function Group({
  label,
  list,
  warn,
}: {
  label: string;
  list: LocalBusiness[];
  warn?: boolean;
}) {
  if (list.length === 0) return null;

  return (
    <section className="rise" style={{ animationDelay: '0.08s' }}>
      <div className="flex items-center gap-3 mb-3">
        <span className="t-label" style={warn ? { color: 'var(--warn)' } : undefined}>
          {label}
        </span>
        <span className="t-num text-[11px]" style={{ color: 'var(--text-faint)' }}>
          {list.length}
        </span>
        <span className="flex-1 h-px" style={{ background: 'var(--line)' }} />
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
        {list.map((b) => (
          <BusinessCard key={b.id} business={b} />
        ))}
      </div>
    </section>
  );
}
