// GET  /api/christmas-party/signups: public list, who's coming and what they're bringing
// POST /api/christmas-party/signups: add an RSVP
// The admin list and removing an RSVP are in functions/christmas-party/admin/signups.js.

import { closed } from "../../_events.js";
import { badRequest, isSpam, readFields, readJson, readPeople } from "../../_input.js";

const LIMITS = { name: 80, bringing_item: 300 };

// Older RSVPs only had a callsign, so fall back to it when name is empty.
export const DISPLAY_NAME = "COALESCE(NULLIF(name, ''), callsign)";

export async function onRequestPost({ request, env }) {
  const over = closed("christmas-party");
  if (over) return over;

  const body = await readJson(request);
  if (!body) return badRequest("Invalid JSON");
  if (isSpam(body)) return Response.json({ ok: true });

  const { values, error } = readFields(body, LIMITS);
  if (error) return badRequest(error);
  if (!values.name) return badRequest("Name or callsign is required");

  const numPeople = readPeople(body.num_people);
  if (!numPeople) return badRequest("Number of people must be between 1 and 20");

  await env.db.prepare(
    "INSERT INTO christmas_party_signups (name, callsign, num_people, bringing_item) VALUES (?, '', ?, ?)"
  ).bind(values.name, numPeople, values.bringing_item).run();

  return Response.json({ ok: true });
}

export async function onRequestGet({ env }) {
  const over = closed("christmas-party");
  if (over) return over;

  const { results } = await env.db.prepare(
    `SELECT ${DISPLAY_NAME} AS name, num_people, bringing_item
     FROM christmas_party_signups ORDER BY created_at, id`
  ).all();
  return Response.json(results, { headers: { "Cache-Control": "no-store" } });
}
