import { badId, forward, segment } from '@/lib/backend';

type Params = { params: Promise<{ id: string }> };

/** Edit, approve, send back or hide */
export async function PATCH(request: Request, { params }: Params) {
  const id = segment((await params).id);
  if (!id) return badId();

  return forward(`/admin/local/${id}`, { method: 'PATCH', withBody: request });
}

/** Remove the listing */
export async function DELETE(_request: Request, { params }: Params) {
  const id = segment((await params).id);
  if (!id) return badId();

  return forward(`/admin/local/${id}`, { method: 'DELETE' });
}
