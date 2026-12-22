// GET  /api/christmas-party/signups: public list, who's coming and what they're bringing
// POST /api/christmas-party/signups: add an RSVP
// The admin list and removing an RSVP are in functions/christmas-party/admin/signups.js.

// Older RSVPs only had a callsign, so fall back to it when name is empty.
export const DISPLAY_NAME = "COALESCE(NULLIF(name, ''), callsign)";

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = String(body.name || "").trim();
  const bringing = String(body.bringing_item || "").trim();
  const numPeople = parseInt(body.num_people, 10);

  if (!name) {
    return Response.json({ error: "Name or callsign is required" }, { status: 400 });
  }
  if (name.length > 80) {
    return Response.json({ error: "Name is too long" }, { status: 400 });
  }
  if (bringing.length > 300) {
    return Response.json({ error: "\"What are you bringing\" is too long" }, { status: 400 });
  }
  if (isNaN(numPeople) || numPeople < 1 || numPeople > 20) {
    return Response.json({ error: "Number of people must be between 1 and 20" }, { status: 400 });
  }

  await env.db.prepare(
    "INSERT INTO christmas_party_signups (name, callsign, num_people, bringing_item) VALUES (?, '', ?, ?)"
  ).bind(name, numPeople, bringing).run();

  return Response.json({ ok: true });
}

export async function onRequestGet({ env }) {
  const { results } = await env.db.prepare(
    `SELECT ${DISPLAY_NAME} AS name, num_people, bringing_item
     FROM christmas_party_signups ORDER BY created_at, id`
  ).all();
  return Response.json(results, { headers: { "Cache-Control": "no-store" } });
}
