import { adminFetch } from '@/lib/api';
import LoadError from '@/components/LoadError';
import StatCard from '@/components/StatCard';
import { errorMessage } from '@/lib/meta';
import AddHoarding from './AddHoarding';
import HoardingCard from './HoardingCard';
import ReviewCard from './ReviewCard';
import VendorRow from './VendorRow';
import type { AdminHoarding, HoardingStats, HoardingVendorProfile } from './types';

export default async function HoardingsPage() {
  let hoardings: AdminHoarding[] = [];
  let vendors: HoardingVendorProfile[] = [];
  let stats: HoardingStats | null = null;
  let error: string | null = null;

  try {
    const data = await adminFetch<{
      hoardings: AdminHoarding[];
      stats: HoardingStats;
      vendors?: HoardingVendorProfile[];
    }>('/admin/hoardings');
    hoardings = data.hoardings || [];
    vendors = data.vendors || [];
    stats = data.stats;
  } catch (err) {
    error = errorMessage(err);
  }

  const newVendors = vendors.filter((v) => v.status === 'pending');

  // Vendors' listings waiting for the team, oldest first so none sit forever
  const waiting = hoardings
    .filter((h) => h.status === 'pending')
    .sort((a, b) => a.updated_at.localeCompare(b.updated_at));

  // Everything else, grouped by city, the way the app offers them
  const byCity = new Map<string, AdminHoarding[]>();
  for (const h of hoardings) {
    if (h.status === 'pending') continue;
    if (!byCity.has(h.city)) byCity.set(h.city, []);
    byCity.get(h.city)!.push(h);
  }

  return (
    <div className="space-y-6">
      <header className="rise flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="t-display">Hoardings</h1>
          <p className="t-body mt-1.5">
            What customers see under Offline Marketing → Hoardings in the
            app. Changes show there straight away. Hoarding vendors who
            sign up on Lasan Hub, and the listings they send in, wait here
            until you approve them.
          </p>
        </div>
        <AddHoarding />
      </header>

      {stats && (
        <div
          className="grid grid-cols-2 lg:grid-cols-5 gap-3 rise"
          style={{ animationDelay: '0.05s' }}
        >
          <StatCard
            label="Waiting for review"
            value={stats.pending}
            accent="var(--warn)"
            urgent={stats.pending > 0}
            sub="Hoardings from vendors"
          />
          <StatCard
            label="New vendors"
            value={stats.vendors_pending ?? 0}
            accent="var(--role-vendor)"
            urgent={(stats.vendors_pending ?? 0) > 0}
            sub={`${stats.vendors ?? 0} hoarding vendor${stats.vendors === 1 ? '' : 's'} in all`}
          />
          <StatCard label="Live in app" value={stats.live} accent="var(--good)" />
          <StatCard label="Available now" value={stats.available} accent="var(--brand)" />
          <StatCard label="Cities" value={stats.cities} accent="var(--accent)" />
        </div>
      )}

      {error && <LoadError message={error} />}

      {/* New sign-ups first — a vendor approved here can then be trusted
          on their listings below */}
      {newVendors.length > 0 && (
        <section className="rise" style={{ animationDelay: '0.07s' }}>
          <SectionTitle label="New hoarding vendors" count={newVendors.length} warn />
          <div className="card overflow-hidden divide-line">
            {newVendors.map((v) => (
              <VendorRow key={v.id} vendor={v} />
            ))}
          </div>
        </section>
      )}

      {waiting.length > 0 && (
        <section className="rise" style={{ animationDelay: '0.08s' }}>
          <SectionTitle label="Hoardings waiting for review" count={waiting.length} warn />

          <div className="grid xl:grid-cols-2 gap-3">
            {waiting.map((h) => (
              <ReviewCard key={h.id} hoarding={h} />
            ))}
          </div>
        </section>
      )}

      {!error && hoardings.length === 0 && (
        <div className="card p-12 text-center rise">
          <p className="t-body">No hoardings yet</p>
          <p className="t-meta mt-1.5">
            Add one with <b>+ Add hoarding</b> and it appears in the app
          </p>
        </div>
      )}

      {[...byCity.entries()].map(([city, list], i) => (
        <section key={city} className="rise" style={{ animationDelay: `${0.1 + i * 0.03}s` }}>
          <div className="flex items-center gap-3 mb-3">
            <span className="t-label">{city}</span>
            <span className="t-num text-[11px]" style={{ color: 'var(--text-faint)' }}>
              {list.length}
            </span>
            <span className="flex-1 h-px" style={{ background: 'var(--line)' }} />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {list.map((h) => (
              <HoardingCard key={h.id} hoarding={h} />
            ))}
          </div>
        </section>
      ))}

      {/* Everyone already decided on — to pause, re-approve or call */}
      {vendors.length > newVendors.length && (
        <section className="rise" style={{ animationDelay: '0.15s' }}>
          <SectionTitle
            label="Hoarding vendors"
            count={vendors.length - newVendors.length}
          />
          <div className="card overflow-hidden divide-line">
            {vendors
              .filter((v) => v.status !== 'pending')
              .map((v) => (
                <VendorRow key={v.id} vendor={v} />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SectionTitle({
  label,
  count,
  warn,
}: {
  label: string;
  count: number;
  warn?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <span className="t-label" style={warn ? { color: 'var(--warn)' } : undefined}>
        {label}
      </span>
      <span className="t-num text-[11px]" style={{ color: 'var(--text-faint)' }}>
        {count}
      </span>
      <span className="flex-1 h-px" style={{ background: 'var(--line)' }} />
    </div>
  );
}
