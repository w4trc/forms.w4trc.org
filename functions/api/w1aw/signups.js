import { closed } from "../../_events.js";
import { badRequest, isSpam, readFields, readJson } from "../../_input.js";

const LIMITS = { time_slot: 10, name: 80, callsign: 20, email: 200 };

export async function onRequestGet({ env }) {
  const over = closed("w1aw");
  if (over) return over;

  const result = await env.db.prepare(
    "SELECT id, time_slot, name, callsign, created_at FROM w1aw_signups ORDER BY time_slot, created_at"
  ).all();

  return Response.json(result.results);
}

export async function onRequestPost({ request, env }) {
  const over = closed("w1aw");
  if (over) return over;

  const body = await readJson(request);
  if (!body) return badRequest("Invalid JSON");
  if (isSpam(body)) return Response.json({ ok: true });

  const { values, error } = readFields(body, LIMITS);
  if (error) return badRequest(error);
  const { time_slot, name, callsign, email } = values;
  if (!time_slot || !name || !callsign || !email) return badRequest("All fields are required");

  const validSlots = ["12pm", "1pm", "2pm", "3pm", "4pm", "5pm"];
  if (!validSlots.includes(time_slot)) {
    return Response.json({ error: "Invalid time slot" }, { status: 400 });
  }

  // Counting and adding in one step keeps two people from taking the last place at once.
  const { meta } = await env.db.prepare(
    `INSERT INTO w1aw_signups (time_slot, name, callsign, email)
     SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM w1aw_signups WHERE time_slot = ?1) < 3`
  ).bind(time_slot, name, callsign.toUpperCase(), email).run();
  if (!meta.changes) return Response.json({ error: "This time slot is full" }, { status: 409 });

  return Response.json({ ok: true });
}
