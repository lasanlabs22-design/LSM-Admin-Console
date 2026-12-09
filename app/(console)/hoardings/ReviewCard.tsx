'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Dialog from '@/components/Dialog';
import HoardingForm from './HoardingForm';
import { type AdminHoarding, rupees, sizeLabel } from './types';

/**
 * A listing a Lasan Hub vendor sent in, waiting for the team. Nothing
 * here is in the app yet — Approve puts it live on Lasan Mart, Reject
 * sends it back to the vendor with a note they see in Lasan Hub.
 */
export default function ReviewCard({ hoarding: h }: { hoarding: AdminHoarding }) {
  const router = useRouter();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [shown, setShown] = useState(0);

  const v = h.vendor;
  const size = sizeLabel(h);
  const vendorNotLive = v && v.status !== 'approved';

  const patch = async (body: Record<string, unknown>) => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/hoardings/${h.id}`, {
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
    <div className="card overflow-hidden grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* ---------- Photos ---------- */}
      <div className="p-3 space-y-2" style={{ background: 'var(--surface-hover)' }}>
        <div className="relative aspect-[16/10] rounded-xl overflow-hidden">
          {h.photos[shown] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={h.photos[shown]} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center t-meta">
              No photo
            </div>
          )}
          <span className="absolute top-2 left-2 pill pill-warn">
            <span className="pill-dot" />
            Waiting for review
          </span>
        </div>

        {h.photos.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto">
            {h.photos.map((url, i) => (
              <button
                key={`${i}-${url}`}
                onClick={() => setShown(i)}
                className="shrink-0 w-14 aspect-[4/3] rounded-md overflow-hidden"
                style={{
                  outline: i === shown ? '2px solid var(--brand)' : 'none',
                  outlineOffset: 1,
                }}
                aria-label={`Photo ${i + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ---------- Details ---------- */}
      <div className="p-4 flex flex-col">
        {/* Who sent it */}
        {v && (
          <div
            className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 mb-3"
            style={{ background: 'var(--brand-soft)' }}
          >
            <div className="min-w-0">
              <div className="t-label" style={{ fontSize: 10 }}>
                From Lasan Hub vendor
              </div>
              <div className="text-[13.5px] font-semibold truncate">
                {v.name}
                {v.company_name ? ` · ${v.company_name}` : ''}
              </div>
            </div>
            <a
              href={`tel:+91${v.phone}`}
              className="t-num text-[12.5px] font-semibold shrink-0"
              style={{ color: 'var(--brand)' }}
            >
              +91 {v.phone}
            </a>
          </div>
        )}

        {vendorNotLive && (
          <p
            className="text-[12px] rounded-lg px-3 py-2 mb-3"
            style={{ background: 'var(--warn-soft)', color: 'var(--text-muted)' }}
          >
            This vendor&apos;s own profile is <b>{v!.status}</b> — check it under
            Lasan Hub before putting their sites live.
          </p>
        )}

        <div className="text-[15px] font-semibold leading-snug">{h.title}</div>
        <div className="t-meta mt-1">
          {h.area}, {h.city}
          {h.address ? ` — ${h.address}` : ''}
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 mt-3 text-[12.5px]">
          <Fact label="Type" value={h.media_type} />
          <Fact label="Size" value={size} />
          <Fact label="Lighting" value={h.illumination} />
          <Fact
            label="Price"
            value={
              h.price_per_month != null
                ? `${rupees(h.price_per_month)}/mo${h.min_months ? ` · min ${h.min_months} mo` : ''}`
                : null
            }
          />
          <Fact label="Facing" value={h.facing} />
          <Fact label="Traffic" value={h.traffic} />
          <Fact
            label="Availability"
            value={
              h.availability === 'booked'
                ? `Booked${h.available_from ? ` · free from ${h.available_from}` : ''}`
                : 'Available now'
            }
          />
          <Fact
            label="Map pin"
            value={
              h.latitude != null && h.longitude != null ? (
                <a
                  href={`https://www.google.com/maps?q=${h.latitude},${h.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--brand)' }}
                >
                  Open in Maps ↗
                </a>
              ) : null
            }
          />
        </dl>

        {h.description && (
          <p className="t-body mt-3 text-[13px] whitespace-pre-line">{h.description}</p>
        )}

        {error && (
          <p className="text-[12px] mt-3" style={{ color: 'var(--bad)' }}>
            {error}
          </p>
        )}

        <div className="flex gap-2 mt-auto pt-4">
          <button
            onClick={() => patch({ status: 'live' })}
            disabled={busy}
            className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold text-white transition disabled:opacity-40"
            style={{ background: 'var(--good)' }}
          >
            {busy ? '…' : 'Approve — show in app'}
          </button>
          <button
            onClick={() => setEditing(true)}
            disabled={busy}
            className="px-4 py-2.5 rounded-xl text-[13px] font-semibold border transition disabled:opacity-40"
            style={{ borderColor: 'var(--line)', color: 'var(--text-muted)' }}
          >
            Edit
          </button>
          <button
            onClick={() => {
              setNote('');
              setRejecting(true);
            }}
            disabled={busy}
            className="px-4 py-2.5 rounded-xl text-[13px] font-semibold border transition disabled:opacity-40"
            style={{ borderColor: 'var(--bad-line)', color: 'var(--bad)' }}
          >
            Reject
          </button>
        </div>
      </div>

      {editing && <HoardingForm hoarding={h} onClose={() => setEditing(false)} />}

      {/* Needs a reason, so the vendor can fix it and send it again */}
      {rejecting && (
        <Dialog label="Send back to vendor" onClose={() => !busy && setRejecting(false)}>
          <h3 className="t-title">Send this back?</h3>
          <p className="t-body mt-2">
            {v?.name || 'The vendor'} sees this note in Lasan Hub, fixes the
            listing and sends it again.
          </p>

          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            autoFocus
            maxLength={500}
            placeholder="e.g. The photo is from night-time — please add a clear daytime photo"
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
              {busy ? 'Sending…' : 'Send back'}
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

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="t-meta" style={{ fontSize: 11 }}>
        {label}
      </dt>
      <dd className="truncate" style={{ color: value ? 'var(--text)' : 'var(--text-faint)' }}>
        {value || '—'}
      </dd>
    </div>
  );
}
