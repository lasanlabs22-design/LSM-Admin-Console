/** A Local business as the backend returns it to the console */
export type LocalBusiness = {
  id: string;
  name: string;
  category: string;
  services: string[];
  about: string | null;
  area: string;
  city: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  photos: string[];
  phone: string;
  status: LocalStatus;
  /** Why it was sent back */
  review_note: string | null;
  /** Null until the owner has an account in the app */
  contact_id: string | null;
  owner_name: string | null;
  consent_at: string;
  created_at: string;
  updated_at: string;
};

export type LocalStatus = 'live' | 'hidden' | 'pending' | 'rejected';

export type LocalStats = {
  total: number;
  live: number;
  pending: number;
  /** Categories with at least one live business */
  categories: number;
};

/** Same ids as the API's src/lib/local.ts and the app's localCategories.ts */
export const CATEGORIES: { id: string; label: string }[] = [
  { id: 'home', label: 'Home Services' },
  { id: 'food', label: 'Food & Cafes' },
  { id: 'health', label: 'Doctors & Clinics' },
  { id: 'beauty', label: 'Beauty & Salon' },
  { id: 'education', label: 'Coaching' },
  { id: 'auto', label: 'Auto Care' },
  { id: 'events', label: 'Events & Wedding' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'retail', label: 'Shops' },
  { id: 'fashion', label: 'Fashion' },
  { id: 'fitness', label: 'Gym & Fitness' },
  { id: 'interiors', label: 'Interiors' },
  { id: 'property', label: 'Real Estate' },
  { id: 'travel', label: 'Travel & Stay' },
  { id: 'jewellery', label: 'Jewellery' },
  { id: 'finance', label: 'Finance' },
  { id: 'other', label: 'Others' },
];

export const categoryLabel = (id: string) =>
  CATEGORIES.find((c) => c.id === id)?.label ?? id;
