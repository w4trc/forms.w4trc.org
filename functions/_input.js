// Shared by the form handlers: read and check what was sent.

/** The JSON object in the request, or null when there isn't one. */
export async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

// Browsers send a line break as two characters but count it as one toward maxlength, so it is made one here.
/** A field as trimmed text. Anything that isn't text or a number counts as blank. */
export function text(value) {
  return typeof value === "string" || typeof value === "number" ? String(value).replace(/\r\n/g, "\n").trim() : "";
}

/** Trims every field in `limits` ({ field: max length }). Returns { values } or { error }. */
export function readFields(body, limits) {
  const values = {};
  for (const [field, max] of Object.entries(limits)) {
    values[field] = text(body[field]);
    if (values[field].length > max) return { error: `One of your answers is too long (max ${max} characters).` };
  }
  return { values };
}

/** A whole number of people from 1 to 20, or null. */
export function readPeople(value) {
  const n = Number(text(value) || NaN);
  return Number.isInteger(n) && n >= 1 && n <= 20 ? n : null;
}

/** Spam trap: people never see the "website" box, so only a script fills it in. */
export function isSpam(body) {
  return Boolean(text(body.website));
}

export function badRequest(error) {
  return Response.json({ error }, { status: 400 });
}
