import { captureException } from "@sentry/cloudflare";
import { sendFormEmail } from "../../_email.js";
import { badRequest, isSpam, readFields, readJson } from "../../_input.js";

// POST /api/2m-net/suggestions: public, send a suggestion.
// Reading them is in functions/survey/admin/net-suggestions/list.js.

const LIMITS = { name: 80, callsign: 20, suggested_datetime: 200, comments: 2000 };

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  if (!body) return badRequest("Invalid JSON");
  if (isSpam(body)) return Response.json({ ok: true });

  const { values, error } = readFields(body, LIMITS);
  if (error) return badRequest(error);
  const { name, suggested_datetime, comments } = values;
  const callsign = values.callsign.toUpperCase();
  const willing_net_control = body.willing_net_control === true;

  if (!name && !callsign) return badRequest("Please provide at least a name or call sign");
  if (!suggested_datetime) return badRequest("Suggested date and time is required");

  await env.db.prepare(
    "INSERT INTO net_suggestions (name, callsign, suggested_datetime, comments, willing_net_control) VALUES (?, ?, ?, ?, ?)"
  ).bind(
    name || null,
    callsign || null,
    suggested_datetime,
    comments || null,
    willing_net_control ? 1 : 0
  ).run();

  // The suggestion is already saved, so an email problem must not fail the submission.
  try {
    await sendFormEmail(env, {
      to: "contact@w4trc.org",
      subject: `2m Net Suggestion from ${[name, callsign].filter(Boolean).join(", ")}`,
      fields: [
        ["Name", name],
        ["Callsign", callsign],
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
