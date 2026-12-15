import { forward } from '@/lib/backend';

/** Sign one photo upload. Cloudinary only takes signed ones. */
export async function POST() {
  return forward('/admin/local/upload-signature', { method: 'POST' });
}
