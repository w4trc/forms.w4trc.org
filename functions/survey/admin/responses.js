// GET    /survey/admin/responses: list all responses
// DELETE /survey/admin/responses?id=N: delete a response (spam cleanup)
//
// Officers only: _middleware.js checks the club Google login first.

export async function onRequestGet({ env }) {
  const { results } = await env.db.prepare(
    'SELECT id, name, callsign, email, phone, contact_ok, answers, created_at FROM survey_responses ORDER BY created_at DESC, id DESC'
  ).all();

  const rows = results.map(r => {
    let answers = {};
    try { answers = JSON.parse(r.answers); } catch {}
    return { ...r, answers };
  });

  return Response.json(rows, { headers: { 'Cache-Control': 'no-store' } });
}

export async function onRequestDelete({ request, env }) {
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Invalid id' }, { status: 400 });
  }

  await env.db.prepare('DELETE FROM survey_responses WHERE id = ?').bind(id).run();
  return Response.json({ ok: true });
}
