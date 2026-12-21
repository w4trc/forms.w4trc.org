import { captureException } from "@sentry/cloudflare";
import { sendFormEmail } from "../../_email.js";

export async function onRequestGet({ env }) {
  const result = await env.db.prepare(
    "SELECT id, name, callsign, suggested_datetime, comments, willing_net_control, created_at FROM net_suggestions ORDER BY created_at DESC"
  ).all();

  return Response.json(result.results);
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { name, callsign, suggested_datetime, comments, willing_net_control } = body;

  if (!name && !callsign) {
    return Response.json({ error: "Please provide at least a name or call sign" }, { status: 400 });
  }

  if (!suggested_datetime) {
    return Response.json({ error: "Suggested date and time is required" }, { status: 400 });
  }

  await env.db.prepare(
    "INSERT INTO net_suggestions (name, callsign, suggested_datetime, comments, willing_net_control) VALUES (?, ?, ?, ?, ?)"
  ).bind(
    name ? name.trim() : null,
    callsign ? callsign.trim().toUpperCase() : null,
    suggested_datetime,
    comments ? comments.trim() : null,
    willing_net_control ? 1 : 0
  ).run();

  // The suggestion is already saved, so an email problem must not fail the submission.
  try {
    await sendFormEmail(env, {
      to: "contact@w4trc.org",
      subject: `2m Net Suggestion from ${[name, callsign].filter(Boolean).join(", ")}`,
      fields: [
        ["Name", name],
        ["Callsign", callsign ? callsign.trim().toUpperCase() : ""],
        ["Suggested date and time", suggested_datetime],
        ["Comments", comments],
        ["Willing to be net control?", willing_net_control ? "Yes" : "No"],
      ],
    });
  } catch (err) {
    console.error("Net suggestion email failed:", err);
    captureException(err);
  }

  return Response.json({ ok: true });
}
