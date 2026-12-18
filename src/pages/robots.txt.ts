import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  return new Response('User-agent: *\nAllow: /\n', {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
