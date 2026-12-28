import { closed } from "../../_events.js";
import { badRequest, isSpam, readFields, readJson, readPeople } from "../../_input.js";

const LIMITS = { name: 80, callsign: 20, potluck_item: 300 };

export async function onRequestGet({ env }) {
  const over = closed("field-day");
  if (over) return over;

  const result = await env.db.prepare(
    "SELECT id, name, callsign, num_people, potluck_item, created_at FROM field_day_signups ORDER BY created_at"
  ).all();

  return Response.json(result.results);
}

export async function onRequestPost({ request, env }) {
  const over = closed("field-day");
  if (over) return over;

  const body = await readJson(request);
  if (!body) return badRequest("Invalid JSON");
  if (isSpam(body)) return Response.json({ ok: true });

  const { values, error } = readFields(body, LIMITS);
  if (error) return badRequest(error);
  if (!values.name || !values.callsign) return badRequest("Name and callsign are required");

  const numPeople = readPeople(body.num_people);
  if (!numPeople) return badRequest("Number of people must be between 1 and 20");

  await env.db.prepare(
    "INSERT INTO field_day_signups (name, callsign, num_people, potluck_item, created_at) VALUES (?, ?, ?, ?, datetime('now'))"
  ).bind(
    values.name,
    values.callsign.toUpperCase(),
    numPeople,
    values.potluck_item
  ).run();

  return Response.json({ ok: true });
}
