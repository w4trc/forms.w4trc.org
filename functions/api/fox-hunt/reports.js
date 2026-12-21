// POST /api/fox-hunt/reports — save a post-hunt report and announce it in Discord

const LIMITS = {
  name: 80,
  callsign: 20,
  location: 300,
  winner: 200,
  participants: 2000,
  comments: 2000,
};

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const report = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    report[field] = String(body[field] ?? "").trim();
    if (report[field].length > max) {
      return Response.json({ error: `${field} is too long (max ${max} characters)` }, { status: 400 });
    }
  }
  report.callsign = report.callsign.toUpperCase();
  report.participants = report.participants.toUpperCase();

  if (!report.name || !report.callsign) {
    return Response.json({ error: "Your name and callsign are required" }, { status: 400 });
  }
  if (!report.winner) {
    return Response.json({ error: "First place winner is required" }, { status: 400 });
  }
  if (!report.participants) {
    return Response.json({ error: "Participating callsigns are required" }, { status: 400 });
  }

  const teamsText = String(body.num_teams ?? "").trim();
  const numTeams = Number(teamsText);
  if (!teamsText || !Number.isInteger(numTeams) || numTeams < 0 || numTeams > 500) {
    return Response.json({ error: "Number of teams must be a whole number from 0 to 500" }, { status: 400 });
  }

  const huntDate = String(body.hunt_date ?? "").trim();
  if (huntDate && !isDate(huntDate)) {
    return Response.json({ error: "Date of the fox hunt is not a valid date" }, { status: 400 });
  }

  await env.db.prepare(
    `INSERT INTO fox_hunt_reports (name, callsign, hunt_date, location, num_teams, winner, participants, comments)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    report.name,
    report.callsign,
    huntDate || null,
    report.location || null,
    numTeams,
    report.winner,
    report.participants,
    report.comments || null
  ).run();

  // The report is already saved, so a Discord problem must not fail the submission.
  try {
    await notifyDiscord(env, { ...report, huntDate, numTeams });
  } catch (err) {
    console.error("Fox hunt Discord notification failed:", err);
  }

  return Response.json({ ok: true });
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !isNaN(d) && d.toISOString().slice(0, 10) === value;
}

async function notifyDiscord(env, r) {
  if (!env.DISCORD_WEBHOOK_URL) return;

  const res = await fetch(env.DISCORD_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: "W4TRC Forms",
      embeds: [
        {
          title: "Fox Hunt Report",
          color: 0xf59e0b,
          fields: [
            { name: "Submitted By", value: `${r.name} (${r.callsign})` },
            { name: "Date", value: r.huntDate || "—", inline: true },
            { name: "Teams", value: String(r.numTeams), inline: true },
            { name: "First Place", value: r.winner, inline: true },
            { name: "Hidden At", value: r.location || "—" },
            // Discord rejects embed fields over 1024 characters.
            { name: "Participants", value: r.participants.slice(0, 1024) },
            { name: "Comments", value: r.comments.slice(0, 1024) || "—" },
          ],
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
