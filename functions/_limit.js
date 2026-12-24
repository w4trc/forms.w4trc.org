// Limits how many forms one internet address can send in an hour, across all the forms that share a limit.
// Only a keyed hash is stored. It changes every hour and is deleted afterwards, so it can't identify anyone.

import { captureException } from "@sentry/cloudflare";

// Generous, because everyone at a meeting shares one internet address.
const PER_HOUR = 20;
const SURVEY_PER_HOUR = 60;

const MAX_BYTES = 256 * 1024;
const MAX_BYTES_WITH_PHOTO = 11 * 1024 * 1024; // A 10 MB photo plus the answers.

/** Middleware for functions/api. */
export async function limitSubmissions({ request, env, next }) {
  if (request.method !== "POST") return next();
  const path = new URL(request.url).pathname;

  const maxBytes = path === "/api/member-spotlight" ? MAX_BYTES_WITH_PHOTO : MAX_BYTES;
  if (Number(request.headers.get("Content-Length")) > maxBytes) {
    return refuse(path, 413, "That is too large to send. Please shorten it or use a smaller photo.");
  }

  const survey = path.startsWith("/api/survey/");
  try {
    const count = await countSubmission(env, request.headers.get("CF-Connecting-IP") || "", survey ? "survey" : "forms");
    if (count > (survey ? SURVEY_PER_HOUR : PER_HOUR)) {
      return refuse(path, 429, "Too many forms have been sent from your connection. Please try again in an hour.");
    }
  } catch (err) {
    // A problem with the counter must not stop real people from sending a form.
    console.error("Submission limit failed:", err);
    captureException(err);
  }
  return next();
}

async function countSubmission(env, ip, group) {
  const hour = Math.floor(Date.now() / 3600000);
  const key = await hash(env.RESEND_API_KEY || "local", `${hour}|${group}|${network(ip)}`);
  const [, { results }] = await env.db.batch([
    env.db.prepare("DELETE FROM submission_limits WHERE hour < ?").bind(hour),
    env.db.prepare(
      `INSERT INTO submission_limits (key, hour, count) VALUES (?, ?, 1)
       ON CONFLICT (key) DO UPDATE SET count = count + 1 RETURNING count`
    ).bind(key, hour),
  ]);
  return results[0].count;
}

/** One home connection owns a whole IPv6 /64, so only the first half of an IPv6 address counts. */
export function network(ip) {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const groups = tail === undefined ? start : [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill("0"), ...end];
  return groups.slice(0, 4).map(g => parseInt(g, 16).toString(16)).join(":");
}

async function hash(secret, value) {
  const encode = s => new TextEncoder().encode(s);
  const key = await crypto.subtle.importKey("raw", encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, encode(value)));
  return [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
}

// The Silent Key form is a plain page load, so its message is shown as text.
function refuse(path, status, error) {
  return path === "/api/submit" ? new Response(error, { status }) : Response.json({ error }, { status });
}
