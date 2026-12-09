'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Dialog from '@/components/Dialog';
import { timeAgo } from '@/lib/meta';
import type { HoardingVendorProfile } from './types';

const STATUS: Record<
  HoardingVendorProfile['status'],
  { label: string; pill: string }
> = {
  pending: { label: 'New — waiting', pill: 'pill-warn' },
  approved: { label: 'Approved', pill: 'pill-good' },
  rejected: { label: 'Rejected', pill: 'pill-bad' },
  paused: { label: 'Paused', pill: 'pill-mute' },
};

/**
 * One Lasan Hub hoarding vendor. Approving their profile is separate
 * from approving each hoarding — this says the business is genuine.
 * Uses the same partner endpoint as the Lasan Hub page, so the vendor
 * gets the same notifications.
 */
export default function VendorRow({ vendor: v }: { vendor: HoardingVendorProfile }) {
  const router = useRouter();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');

  const status = STATUS[v.status] || STATUS.pending;

  const patch = async (body: Record<string, unknown>) => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/influencers/${v.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Could not update');
        return;
      }
      setRejecting(false);
      router.refresh();
    } catch {
      setError('Could not reach the server');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3.5">
      {v.photo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={v.photo_url}
          alt=""
          className="w-10 h-10 rounded-full object-cover shrink-0"
          style={{ background: 'var(--surface-hover)' }}
        />
      ) : (
        <div
          className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center font-semibold text-white text-[13px]"
          style={{ background: 'var(--role-vendor)' }}
        >
          {(v.company_name || v.name).charAt(0).toUpperCase()}
        </div>
      )}

      <div className="flex-1 min-w-[180px]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[14px] font-semibold">
            {v.company_name || v.name}
          </span>
          <span className={`pill ${status.pill}`}>
            <span className="pill-dot" />
            {status.label}
          </span>
        </div>
        <div className="t-meta mt-0.5" style={{ fontSize: 12 }}>
          {v.name}
          {v.city ? ` · ${v.city}` : ''} ·{' '}
          <a href={`tel:+91${v.phone}`} className="t-num" style={{ color: 'var(--brand)' }}>
            +91 {v.phone}
          </a>
          {' · '}
          {v.listings === 0
            ? 'no hoardings yet'
            : `${v.listings} hoarding${v.listings === 1 ? '' : 's'}, ${v.live_listings} live`}
          {' · '}joined {timeAgo(v.created_at)}
        </div>
        {v.bio && (
          <p className="t-meta mt-1 line-clamp-2" style={{ fontSize: 12 }}>
            {v.bio}
          </p>
        )}
        {v.status === 'rejected' && v.review_note && (
          <p className="text-[12px] mt-1" style={{ color: 'var(--bad)' }}>
            {v.review_note}
          </p>
        )}
        {error && (
          <p className="text-[12px] mt-1" style={{ color: 'var(--bad)' }}>
            {error}
          </p>
        )}
      </div>

      <div className="flex gap-1.5 shrink-0">
        {v.status !== 'approved' && (
          <button
            onClick={() => patch({ status: 'approved' })}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg text-[12.5px] font-semibold text-white transition disabled:opacity-40"
            style={{ background: 'var(--good)' }}
          >
            {busy ? '…' : 'Approve'}
          </button>
        )}
        {v.status === 'approved' && (
          <button
            onClick={() => patch({ status: 'paused' })}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg text-[12.5px] font-semibold border transition disabled:opacity-40"
            style={{ borderColor: 'var(--line)', color: 'var(--text-muted)' }}
          >
            Pause
          </button>
        )}
        {v.status !== 'rejected' && (
          <button
            onClick={() => {
              setNote(v.review_note || '');
              setRejecting(true);
            }}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg text-[12.5px] font-semibold border transition disabled:opacity-40"
            style={{ borderColor: 'var(--bad-line)', color: 'var(--bad)' }}
          >
            Reject
          </button>
        )}
      </div>

      {rejecting && (
        <Dialog
          label={`Reject ${v.company_name || v.name}`}
          onClose={() => !busy && setRejecting(false)}
        >
          <h3 className="t-title">Reject {v.company_name || v.name}?</h3>
          <p className="t-body mt-2">
            They see this note in Lasan Hub and can fix their profile and
            reapply. While rejected, they can&apos;t list hoardings.
          </p>

          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            autoFocus
            placeholder="e.g. We couldn't verify the company — please add the registered name"
            className="w-full rounded-xl px-4 py-3 mt-4 text-[14px] border outline-none resize-none"
            style={{
              background: 'var(--surface-hover)',
              borderColor: 'var(--line)',
              color: 'var(--text)',
            }}
          />

          {error && (
            <p className="text-[12px] mt-2" style={{ color: 'var(--bad)' }}>
              {error}
            </p>
          )}

          <div className="flex gap-2 mt-5">
            <button
              onClick={() => patch({ status: 'rejected', reviewNote: note.trim() })}
              disabled={busy || note.trim().length < 3}
              className="flex-1 py-3 rounded-xl font-semibold text-[14px] text-white transition disabled:opacity-30"
              style={{ background: 'var(--bad)' }}
            >
              {busy ? 'Saving…' : 'Reject'}
            </button>
            <button
              onClick={() => setRejecting(false)}
              disabled={busy}
              className="px-5 py-3 rounded-xl font-semibold text-[14px] border"
              style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}
            >
              Cancel
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
