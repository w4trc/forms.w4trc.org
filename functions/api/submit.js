// POST /api/submit — email a Silent Key submission

import { captureException } from "@sentry/cloudflare";
import { sendFormEmail } from "../_email.js";
import { isSpam, readFields } from "../_input.js";

const LIMITS = {
  submitter_name: 100,
  submitter_email: 200,
  sk_name: 100,
  callsign: 20,
  year_born: 10,
  year_passed: 10,
  description: 5000,
  obituary_url: 1000,
};

export async function onRequestPost({ request, env }) {
  let form;
  try {
    form = Object.fromEntries(await request.formData());
  } catch {
    return fail("The form could not be read. Please go back and try again.", 400);
  }
  const thanks = Response.redirect(new URL("/thank-you.html", request.url), 303);
  if (isSpam(form)) return thanks;

  const { values: fields, error } = readFields(form, LIMITS);
  if (error) return fail(`${error} Please go back and shorten it.`, 400);
  if (!fields.submitter_name || !fields.submitter_email || !fields.sk_name) {
    return fail("Please go back and fill in your name, your email and the Silent Key's name.", 400);
  }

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
    return fail("Sorry, your submission could not be sent. Please go back and try again, or email contact@w4trc.org.", 502);
  }

  return thanks;
}

function fail(message, status) {
  return new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
