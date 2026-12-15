'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Dialog from '@/components/Dialog';
import BusinessForm from './BusinessForm';
import { categoryLabel, type LocalBusiness, type LocalStatus } from './types';

const SMALL = { height: 34, fontSize: 12.5, padding: '0 12px' };

const STATUS: Record<LocalStatus, { label: string; pill: string }> = {
  pending: { label: 'Waiting for review', pill: 'pill-warn' },
  live: { label: 'Live', pill: 'pill-good' },
  hidden: { label: 'Hidden', pill: 'pill-mute' },
  rejected: { label: 'Sent back', pill: 'pill-bad' },
};

/** One business, with everything needed to check it and decide */
export default function BusinessCard({ business: b }: { business: LocalBusiness }) {
  const router = useRouter();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [dialog, setDialog] = useState<'reject' | 'delete' | null>(null);
  const [note, setNote] = useState('');

  const status = STATUS[b.status];

  const call = async (method: 'PATCH' | 'DELETE', body?: object) => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/local/${b.id}`, {
        method,
        ...(body
          ? {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            }
          : {}),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Could not update');
        return;
      }
      setDialog(null);
      router.refresh();
    } catch {
      setError('Could not reach the server');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card p-4 flex flex-col">
      <div className="flex gap-3.5">
        {b.photos[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={b.photos[0]}
            alt=""
            className="w-20 h-20 rounded-xl object-cover shrink-0"
            style={{ background: 'var(--surface-hover)' }}
          />
        )}
        <div className="min-w-0 flex-1">
          <span className={`pill ${status.pill}`}>
            <span className="pill-dot" />
            {status.label}
          </span>
          <div className="text-[15px] font-semibold leading-snug mt-1.5">{b.name}</div>
          <div className="t-meta mt-0.5">
            {categoryLabel(b.category)} · {b.area}, {b.city}
          </div>
        </div>
      </div>

      {b.photos.length > 1 && (
        <div className="flex gap-1.5 mt-3 overflow-x-auto">
          {b.photos.slice(1).map((url) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="w-14 h-11 rounded-md object-cover" />
            </a>
          ))}
        </div>
      )}

      <div className="text-[13px] mt-3" style={{ color: 'var(--text-muted)' }}>
        {b.services.join(' · ')}
      </div>
      {b.about && (
        <p className="t-body mt-2 text-[13px] whitespace-pre-line">{b.about}</p>
      )}

      <div className="text-[12.5px] mt-3 space-y-1" style={{ color: 'var(--text-muted)' }}>
        <div>
          <a
            href={`tel:+91${b.phone}`}
            className="t-num font-semibold"
            style={{ color: 'var(--brand)' }}
          >
            +91 {b.phone}
          </a>
          {' · '}
          {b.contact_id ? b.owner_name : 'Owner not in the app yet'}
        </div>
        {b.address && <div>{b.address}</div>}
        {b.latitude != null && b.longitude != null && (
          <a
            href={`https://www.google.com/maps?q=${b.latitude},${b.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--brand)' }}
          >
            Open in Maps ↗
          </a>
        )}
      </div>

      {b.status === 'rejected' && b.review_note && (
        <div
          className="text-[12px] rounded-lg px-2.5 py-2 mt-3"
          style={{ background: 'var(--bad-soft)', color: 'var(--text-muted)' }}
        >
          Waiting on the owner: {b.review_note}
        </div>
      )}

      {error && (
        <p className="text-[12px] mt-3" style={{ color: 'var(--bad)' }}>
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5 mt-auto pt-4">
        {b.status !== 'live' && (
          <button
            onClick={() => call('PATCH', { status: 'live' })}
            disabled={busy}
            className="btn text-white w-full"
            style={{ ...SMALL, background: 'var(--good)' }}
          >
            {b.status === 'hidden' ? 'Show in app' : 'Approve'}
          </button>
        )}
        {b.status === 'pending' && (
          <button
            onClick={() => {
              setNote('');
              setDialog('reject');
            }}
            disabled={busy}
            className="btn btn-ghost"
            style={SMALL}
          >
            Send back
          </button>
        )}
        <button
          onClick={() => setEditing(true)}
          disabled={busy}
          className="btn btn-ghost"
          style={SMALL}
        >
          Edit
        </button>
        {b.status === 'live' && (
          <button
            onClick={() => call('PATCH', { status: 'hidden' })}
            disabled={busy}
            className="btn btn-ghost"
            style={SMALL}
          >
            Hide
          </button>
        )}
        <button
          onClick={() => setDialog('delete')}
          disabled={busy}
          className="btn btn-ghost"
          style={{ ...SMALL, color: 'var(--bad)' }}
        >
          Delete
        </button>
      </div>

      {editing && <BusinessForm business={b} onClose={() => setEditing(false)} />}

      {dialog === 'reject' && (
        <Dialog label="Send back to owner" onClose={() => !busy && setDialog(null)}>
          <h2 className="t-title">Send this back?</h2>
          <p className="t-body mt-2">
            The owner sees this note in Lasan Mart, fixes the listing and sends
            it again.
          </p>
          <textarea
            className="field resize-none mt-4"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            autoFocus
            maxLength={500}
            placeholder="e.g. Please add a photo of your shop front"
          />
          <div className="flex gap-2 mt-5">
            <button
              onClick={() =>
                call('PATCH', { status: 'rejected', reviewNote: note.trim() })
              }
              disabled={busy || note.trim().length < 3}
              className="btn btn-bad flex-1"
            >
              {busy ? 'Sending…' : 'Send back'}
            </button>
            <button
              onClick={() => setDialog(null)}
              disabled={busy}
              className="btn btn-ghost"
            >
              Cancel
            </button>
          </div>
        </Dialog>
      )}

      {dialog === 'delete' && (
        <Dialog label="Delete business" onClose={() => !busy && setDialog(null)}>
          <h2 className="t-title">Delete this listing?</h2>
          <p className="t-body mt-2">
            “{b.name}” disappears from the app straight away and can&apos;t be
            brought back. To take it down for a while, use <b>Hide</b>.
          </p>
          <div className="flex gap-2 mt-5">
            <button
              onClick={() => call('DELETE')}
              disabled={busy}
              className="btn btn-bad flex-1"
            >
              {busy ? 'Deleting…' : 'Delete'}
            </button>
            <button
              onClick={() => setDialog(null)}
              disabled={busy}
              className="btn btn-ghost"
            >
              Cancel
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
