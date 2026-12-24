// POST /api/member-spotlight — save a spotlight submission and photo, then email it

import { Buffer } from "node:buffer";
import { captureException } from "@sentry/cloudflare";
import { sendFormEmail } from "../_email.js";
import { isSpam, readFields } from "../_input.js";

const LIMITS = {
  name: 80,
  callsign: 20,
  email: 200,
  licensed: 200,
  story: 5000,
  favorite: 5000,
  memorable: 5000,
  off_air: 5000,
  fun_fact: 5000,
};
const REQUIRED = ["name", "callsign", "email", "licensed", "story", "favorite"];
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

export async function onRequestPost({ request, env }) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return fail("The form could not be read. Please try again.");
  }

  if (isSpam({ website: form.get("website") })) return Response.json({ ok: true });

  const { values: entry, error } = readFields(Object.fromEntries(form), LIMITS);
  if (error) return fail(error);
  if (REQUIRED.some(field => !entry[field])) return fail("Please fill in all of the required questions.");
  entry.callsign = entry.callsign.toUpperCase();
  const videoInterest = form.get("video_interest") === "yes";

  const upload = form.get("photo");
  const photo = upload instanceof File && upload.size > 0 ? upload : null;
  if (photo && !photo.type.startsWith("image/")) return fail("The photo must be an image file.");
  if (photo && photo.size > MAX_PHOTO_BYTES) return fail("That photo is too large. Please choose one under 10 MB.");

  let photoKey = null;
  let photoBytes = null;
  if (photo) {
    photoBytes = await photo.arrayBuffer();
    const safeName = photo.name.replace(/[^\w.-]+/g, "_").slice(-80) || "photo";
    photoKey = `member-spotlight/${crypto.randomUUID()}-${safeName}`;
    await env.uploads.put(photoKey, photoBytes, { httpMetadata: { contentType: photo.type } });
  }

  await env.db.prepare(
    `INSERT INTO member_spotlights
       (name, callsign, email, licensed, story, favorite, memorable, off_air, fun_fact, video_interest, photo_key)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    entry.name,
    entry.callsign,
    entry.email,
    entry.licensed,
    entry.story,
    entry.favorite,
    entry.memorable || null,
    entry.off_air || null,
    entry.fun_fact || null,
    videoInterest ? 1 : 0,
    photoKey
  ).run();

  // The submission is already saved, so an email problem must not fail it.
  try {
    await sendFormEmail(env, {
      subject: `Member Spotlight: ${entry.name} (${entry.callsign})`,
      replyTo: entry.email,
      fields: [
        ["Name", entry.name],
        ["Callsign", entry.callsign],
        ["Email", entry.email],
        ["How long have you been a ham?", entry.licensed],
        ["What got you started in ham radio?", entry.story],
        ["Favorite thing to do on the air", entry.favorite],
        ["Most memorable contact or on-air moment", entry.memorable],
        ["What do you do when you're not on the radio?", entry.off_air],
        ["One thing most club members don't know about you", entry.fun_fact],
        ["Open to a video interview?", videoInterest ? "Yes" : "No"],
        ["Photo", photo ? "Attached" : "None. Take one at a meeting."],
      ],
      attachments: photo
        ? [{ filename: photo.name || "photo.jpg", content: Buffer.from(photoBytes).toString("base64") }]
        : undefined,
    });
  } catch (err) {
    console.error("Member spotlight email failed:", err);
    captureException(err);
  }

  return Response.json({ ok: true });
}

function fail(error) {
  return Response.json({ error }, { status: 400 });
}
