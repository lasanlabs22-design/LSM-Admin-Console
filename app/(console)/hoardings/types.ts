/** A hoarding as the backend returns it */
export type AdminHoarding = {
  id: string;
  title: string;
  media_type: string;
  city: string;
  area: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  width_ft: number | null;
  height_ft: number | null;
  illumination: string | null;
  facing: string | null;
  traffic: string | null;
  price_per_month: number | null;
  min_months: number | null;
  availability: 'available' | 'booked';
  /** YYYY-MM-DD */
  available_from: string | null;
  photos: string[];
  description: string | null;
  /** pending and rejected only happen to listings vendors sent in */
  status: HoardingStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
  /** Null for the team's own listings */
  vendor_id: string | null;
  /** Why it was sent back to the vendor */
  review_note: string | null;
  /** Who sent it in from Lasan Hub */
  vendor: HoardingVendor | null;
};

export type HoardingStatus = 'live' | 'hidden' | 'pending' | 'rejected';

export type HoardingVendor = {
  id: string;
  name: string;
  company_name: string | null;
  phone: string;
  /** Their Lasan Hub profile's own review state */
  status: 'pending' | 'approved' | 'rejected' | 'paused';
};

export type HoardingStats = {
  total: number;
  live: number;
  available: number;
  /** Vendor listings waiting for the team */
  pending: number;
  cities: number;
  /** Lasan Hub vendors who picked Hoardings */
  vendors: number;
  /** Of those, sign-ups waiting for the team */
  vendors_pending: number;
};

/**
 * A Lasan Hub vendor who picked Hoardings. Their sign-up is reviewed
 * here rather than on the Lasan Hub page.
 */
export type HoardingVendorProfile = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  photo_url: string | null;
  company_name: string | null;
  city: string | null;
  bio: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'paused';
  review_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  /** How many hoardings they've listed, and how many are live */
  listings: number;
  live_listings: number;
};

/** The choices the form offers; the backend accepts any short text */
export const MEDIA_TYPES = [
  'Billboard',
  'Unipole',
  'Gantry',
  'Bus Shelter',
  'LED Screen',
  'Pole Kiosk',
  'Wall Wrap',
  'Other',
];

export const ILLUMINATION = ['Front-lit', 'Back-lit', 'Non-lit', 'Digital'];

/** ₹1,25,000 — Indian grouping */
export function rupees(n: number | null | undefined): string {
  if (n == null) return '—';
  return `₹${n.toLocaleString('en-IN')}`;
}

export function sizeLabel(h: Pick<AdminHoarding, 'width_ft' | 'height_ft'>) {
  if (!h.width_ft || !h.height_ft) return null;
  return `${h.width_ft} × ${h.height_ft} ft`;
}
