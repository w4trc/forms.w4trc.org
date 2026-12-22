import { accessEmail, isSameOrigin } from './_access.js';

// Middleware for the admin pages and their data. Each admin folder's _middleware.js uses it.
export async function requireAdmin({ request, env, next }) {
  if (!(await accessEmail(request, env))) {
    return Response.json({ error: 'This page needs a W4TRC Google login that has access.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!['GET', 'HEAD'].includes(request.method) && !isSameOrigin(request)) {
    return Response.json({ error: 'Bad origin' }, { status: 403 });
  }
  return next();
}
