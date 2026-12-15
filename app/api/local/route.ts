import { forward } from '@/lib/backend';

/** Add a business for an owner who agreed */
export async function POST(request: Request) {
  return forward('/admin/local', { method: 'POST', withBody: request });
}
