'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Dialog from '@/components/Dialog';
import { errorMessage } from '@/lib/meta';
import { CATEGORIES, type LocalBusiness } from './types';

const MAX_PHOTOS = 5;
const MAX_MB = 10;

/** Signs, then uploads one photo straight to Cloudinary */
async function uploadPhoto(file: File): Promise<string> {
  const sigRes = await fetch('/api/local/upload-signature', { method: 'POST' });
  const sig = await sigRes.json().catch(() => ({}));
  if (!sigRes.ok || !sig.signature) {
    throw new Error(sig.error || 'Could not start the upload');
  }

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', sig.timestamp);
  form.append('folder', sig.folder);
  form.append('signature', sig.signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
    { method: 'POST', body: form }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) throw new Error('Photo upload failed');
  return data.secure_url as string;
}

/** "13.6288, 79.4192" pasted from Google Maps. Null if empty, false if wrong. */
function parsePin(raw: string): { lat: number; lng: number } | null | false {
  if (!raw.trim()) return null;
  const m = raw.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (!m) return false;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) > 90 || Math.abs(lng) > 180 ? false : { lat, lng };
}

type Props = {
  /** Editing this one; without it the form adds a new business */
  business?: LocalBusiness;
  onClose: () => void;
};

export default function BusinessForm({ business: b, onClose }: Props) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(b?.name ?? '');
  const [category, setCategory] = useState(b?.category ?? '');
  const [services, setServices] = useState(b?.services.join(', ') ?? '');
  const [phone, setPhone] = useState(b?.phone ?? '');
  const [about, setAbout] = useState(b?.about ?? '');
  const [area, setArea] = useState(b?.area ?? '');
  const [city, setCity] = useState(b?.city ?? 'Tirupati');
  const [address, setAddress] = useState(b?.address ?? '');
  const [pin, setPin] = useState(
    b?.latitude != null && b?.longitude != null ? `${b.latitude}, ${b.longitude}` : ''
  );
  const [photos, setPhotos] = useState<string[]>(b?.photos ?? []);
  const [ownerAgreed, setOwnerAgreed] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const busy = saving || uploading;

  const addPhotos = async (files: FileList | null) => {
    const picked = Array.from(files ?? []).slice(0, MAX_PHOTOS - photos.length);
    if (picked.length === 0) return;
    setError('');

    const bad = picked.find(
      (f) => !f.type.startsWith('image/') || f.size > MAX_MB * 1024 * 1024
    );
    if (bad) return setError(`${bad.name} must be an image under ${MAX_MB}MB`);

    setUploading(true);
    try {
      // One at a time, so they keep the order they were picked in
      for (const f of picked) {
        const url = await uploadPhoto(f);
        setPhotos((prev) => [...prev, url]);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const save = async () => {
    setError('');
    const spot = parsePin(pin);
    if (spot === false) return setError('Map pin should look like 13.6288, 79.4192');

    setSaving(true);
    try {
      const res = await fetch(b ? `/api/local/${b.id}` : '/api/local', {
        method: b ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          category,
          services: services.split(','),
          about,
          area,
          city,
          address,
          latitude: spot ? spot.lat : null,
          longitude: spot ? spot.lng : null,
          photos,
          ...(b ? {} : { phone, ownerAgreed }),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not save the business');
      }
      router.refresh();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      label={b ? 'Edit business' : 'Add business'}
      size="panel"
      onClose={() => {
        // Don't drop a half-finished upload or save
        if (!busy) onClose();
      }}
    >
      <div className="p-5 sm:p-6 space-y-5">
        <h2 className="t-title">{b ? 'Edit business' : 'Add a business'}</h2>

        <section className="grid sm:grid-cols-2 gap-3">
          <Field label="Business name" className="sm:col-span-2">
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
            />
          </Field>

          <Field label="Category">
            <select
              className="field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Choose one</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Mobile number"
            hint={b ? "Can't be changed: it's how the owner signs in" : undefined}
          >
            <input
              className="field"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={!!b}
              placeholder="10 digits"
              maxLength={16}
            />
          </Field>

          <Field
            label="Services"
            hint="What customers search for, separated by commas (up to 8)"
            className="sm:col-span-2"
          >
            <input
              className="field"
              value={services}
              onChange={(e) => setServices(e.target.value)}
              placeholder="Plumber, Tap repair, Water tank cleaning"
            />
          </Field>

          <Field label="About" className="sm:col-span-2">
            <textarea
              className="field resize-none"
              rows={3}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              maxLength={500}
            />
          </Field>

          <Field label="Area">
            <input
              className="field"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="KT Road"
              maxLength={80}
            />
          </Field>
          <Field label="City">
            <input
              className="field"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              maxLength={60}
            />
          </Field>
          <Field label="Full address" className="sm:col-span-2">
            <input
              className="field"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              maxLength={250}
            />
          </Field>
          <Field
            label="Map pin"
            hint="In Google Maps, right-click the spot and click the numbers to copy them. Without it, the business can't appear by distance."
            className="sm:col-span-2"
          >
            <input
              className="field"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="13.6288, 79.4192"
            />
          </Field>
        </section>

        <section>
          <Label hint="The first one shows in the list">Photos</Label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {photos.map((url) => (
              <div key={url} className="relative aspect-[4/3] rounded-xl overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={() => setPhotos((prev) => prev.filter((p) => p !== url))}
                  disabled={busy}
                  className="absolute bottom-1 right-1 px-2 py-1 text-[10.5px] font-semibold rounded-md text-white"
                  style={{ background: 'var(--bad)' }}
                >
                  Remove
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <button
                onClick={() => fileInput.current?.click()}
                disabled={busy}
                className="aspect-[4/3] rounded-xl border-2 border-dashed text-[12px] font-medium disabled:opacity-50"
                style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}
              >
                {uploading ? 'Uploading…' : '+ Add'}
              </button>
            )}
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => addPhotos(e.target.files)}
          />
        </section>

        {!b && (
          <label className="flex items-start gap-3 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              checked={ownerAgreed}
              onChange={(e) => setOwnerAgreed(e.target.checked)}
              className="mt-1"
            />
            <span>
              The owner agreed to show these details and their phone number to
              everyone using Lasan Mart.
            </span>
          </label>
        )}

        {error && (
          <p className="text-[13px]" style={{ color: 'var(--bad)' }}>
            {error}
          </p>
        )}

        <div className="flex gap-2 pt-1">
          <button onClick={save} disabled={busy} className="btn btn-primary flex-1">
            {saving ? 'Saving…' : b ? 'Save changes' : 'Add to the app'}
          </button>
          <button onClick={onClose} disabled={busy} className="btn btn-ghost">
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}

function Label({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-1.5">
      <span className="t-label">{children}</span>
      {hint && (
        <span className="t-meta ml-2" style={{ fontSize: 11 }}>
          {hint}
        </span>
      )}
    </div>
  );
}

function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className ?? ''}`}>
      <Label hint={hint}>{label}</Label>
      {children}
    </label>
  );
}
