import { badRequest, isSpam, readFields, readJson } from "../../_input.js";

const LIMITS = { time_slot: 10, name: 80, callsign: 20, email: 200 };

export async function onRequestGet({ env }) {
  const result = await env.db.prepare(
    "SELECT id, time_slot, name, callsign, created_at FROM w1aw_signups ORDER BY time_slot, created_at"
  ).all();

  return Response.json(result.results);
}

export async function onRequestPost({ request, env }) {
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

  const { results: existing } = await env.db.prepare(
    "SELECT COUNT(*) AS count FROM w1aw_signups WHERE time_slot = ?"
  ).bind(time_slot).all();

  if (existing[0].count >= 3) {
    return Response.json({ error: "This time slot is full" }, { status: 409 });
  }

  await env.db.prepare(
    "INSERT INTO w1aw_signups (time_slot, name, callsign, email) VALUES (?, ?, ?, ?)"
  ).bind(time_slot, name, callsign.toUpperCase(), email).run();

  return Response.json({ ok: true });
}
