// POST /api/submit — email a Silent Key submission

import { captureException } from "@sentry/cloudflare";
import { sendFormEmail } from "../_email.js";

export async function onRequestPost({ request, env }) {
  const fields = Object.fromEntries(await request.formData());

  try {
    await sendFormEmail(env, {
      subject: `Silent Key Submission: ${fields.sk_name}${fields.callsign ? ` (${fields.callsign})` : ""}`,
      replyTo: fields.submitter_email,
      fields: [
        ["Submitted By", `${fields.submitter_name} (${fields.submitter_email})`],
        ["Name", fields.sk_name],
        ["Callsign", fields.callsign],
        ["Born", fields.year_born],
        ["Passed", fields.year_passed],
        ["Description", fields.description],
        ["Obituary", fields.obituary_url],
      ],
    });
  } catch (err) {
    // Nothing else stores this form, so the sender has to know it did not go through.
    console.error("Silent Key email failed:", err);
    captureException(err);
    return new Response(
      "Sorry, your submission could not be sent. Please go back and try again, or email contact@w4trc.org.",
      { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  return Response.redirect(new URL("/thank-you.html", request.url), 303);
}
