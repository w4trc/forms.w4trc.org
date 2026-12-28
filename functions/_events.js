// The last day of each event. Sign-ups close and the public list comes down when that day ends in Kingsport.
// To reuse a form, change its date here and the details on its page, and clear last year's rows from its table.
export const LAST_DAY = {
  "w1aw": "2026-06-13",
  "field-day": "2026-06-28",
  "picnic": "2026-08-13",
  "christmas-party": "2026-12-10",
};

/** A refusal when the event is over, or null while it is open. The page shows its "closed" message on a 410. */
export function closed(event) {
  // The en-CA date format is YYYY-MM-DD.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  if (today <= LAST_DAY[event]) return null;
  return Response.json(
    { error: "This event is over, so sign-ups are closed." },
    { status: 410, headers: { "Cache-Control": "no-store" } }
  );
}
