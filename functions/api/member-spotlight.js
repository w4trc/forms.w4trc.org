export async function onRequestPost({ request, env }) {
  const formData = await request.formData();

  const callsign = formData.get('callsign') || '—';
  const name     = formData.get('name')     || '—';
  const email    = formData.get('email')    || '—';
  const licensed = formData.get('licensed') || '—';
  const story    = formData.get('story')    || '—';
  const fun_fact = formData.get('fun_fact') || '—';
  const memorable = formData.get('memorable') || '—';
  const favorite = formData.get('favorite') || '—';
  const off_air  = formData.get('off_air')  || '—';
  const video_interest = formData.get('video_interest') === 'yes' ? 'Yes' : 'No';
  const photo    = formData.get('photo');

  const embed = {
    title: `Member Spotlight — ${callsign}`,
    color: 0xf59e0b,
    fields: [
      { name: 'Name',           value: name,      inline: true },
      { name: 'Callsign',       value: callsign,  inline: true },
      { name: 'Email',          value: email },
      { name: 'How Long a Ham', value: licensed },
      { name: 'What Got Them Started', value: story.slice(0, 1024) },
      { name: 'Favorite Thing on the Air', value: favorite.slice(0, 1024) },
      { name: 'Most Memorable Contact or Moment', value: memorable.slice(0, 1024) },
      { name: 'When Not on the Radio', value: off_air.slice(0, 1024) },
      { name: 'Most Members Don\'t Know', value: fun_fact.slice(0, 1024) },
      { name: 'Open to Video Interview?', value: video_interest, inline: true },
    ],
  };

  const payload = { username: 'W4TRC Forms', embeds: [embed] };

  if (photo && photo.size > 0) {
    const discordForm = new FormData();
    discordForm.append('payload_json', JSON.stringify(payload));
    discordForm.append('files[0]', photo, photo.name || 'photo.jpg');

    await fetch(env.DISCORD_WEBHOOK_URL, {
      method: 'POST',
      body: discordForm,
    });
  } else {
    await fetch(env.DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  return Response.redirect(new URL('/thank-you.html', request.url), 303);
}
