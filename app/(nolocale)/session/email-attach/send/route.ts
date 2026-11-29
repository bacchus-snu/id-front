import { apiUrl } from '@/api';

export async function POST(request: Request): Promise<Response> {
  const body = await request.arrayBuffer();
  return fetch(apiUrl('/api/email/attach/send'), {
    method: 'post',
    body,
    headers: {
      'content-type': request.headers.get('content-type') ?? 'application/json',
    },
  });
}
