// POST /api/comments: email a comment to the club

import { captureException } from "@sentry/cloudflare";
import { sendFormEmail } from "../_email.js";
import { badRequest, isSpam, readFields, readJson } from "../_input.js";

const LIMITS = { name: 100, email: 200, message: 5000 };

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  if (!body) return badRequest("Invalid JSON");
  if (isSpam(body)) return Response.json({ ok: true });

  const { values, error } = readFields(body, LIMITS);
  if (error) return badRequest(error);
  if (!values.message) return badRequest("Message is required");

  try {
    await sendFormEmail(env, {
      to: "contact@w4trc.org",
      subject: "Comments & Suggestions — W4TRC",
      replyTo: values.email,
      fields: [
        ["From", values.name || (values.email ? "" : "Submitted anonymously")],
        ["Email", values.email],
        ["Message", values.message],
      ],
    });
  } catch (err) {
    // Nothing else stores this form, so the sender has to know it did not go through.
    console.error("Comment email failed:", err);
    captureException(err);
    return Response.json(
      { error: "Your message could not be sent. Please try again, or email contact@w4trc.org." },
      { status: 502 }
    );
  }

  return Response.json({ ok: true });
}
