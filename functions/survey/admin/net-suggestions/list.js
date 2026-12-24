// GET /survey/admin/net-suggestions/list: every 2m net suggestion
//
// Officers only: ../_middleware.js checks the club Google login first. It sits under /survey/admin because
// the Cloudflare Access application already covers that path.

export async function onRequestGet({ env }) {
  const { results } = await env.db.prepare(
    "SELECT id, name, callsign, suggested_datetime, comments, willing_net_control, created_at FROM net_suggestions ORDER BY created_at DESC"
  ).all();
  return Response.json(results, { headers: { "Cache-Control": "no-store" } });
}
