// GET    /christmas-party/admin/signups: every RSVP, with id and timestamp
// DELETE /christmas-party/admin/signups?id=N: remove an RSVP
//
// Officers only: _middleware.js checks the club Google login first.

import { DISPLAY_NAME } from "../../api/christmas-party/signups.js";

export async function onRequestGet({ env }) {
  const { results } = await env.db.prepare(
    `SELECT id, ${DISPLAY_NAME} AS name, num_people, bringing_item, created_at
     FROM christmas_party_signups ORDER BY created_at, id`
  ).all();
  return Response.json(results, { headers: { "Cache-Control": "no-store" } });
}

export async function onRequestDelete({ request, env }) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  await env.db.prepare("DELETE FROM christmas_party_signups WHERE id = ?").bind(id).run();
  return Response.json({ ok: true });
}
