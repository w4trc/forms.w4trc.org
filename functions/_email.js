// Shared by the form handlers: email a submission to the club through Resend.
// Throws if the email could not be sent.

const DEFAULT_TO = "n4jhc@w4trc.org";

// fields: [label, value] pairs. attachments: [{ filename, content (base64) }]
export async function sendFormEmail(env, { to = DEFAULT_TO, subject, fields, replyTo, attachments }) {
  const text = fields.map(([label, value]) => `${label}:\n${value || "—"}`).join("\n\n");
  // Resend rejects the whole email if reply_to is not a valid address.
  const validReplyTo = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(replyTo || "");

  const res = await fetch(env.RESEND_API_URL || "https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: "W4TRC Forms <noreply@w4trc.org>",
      to: [to],
      reply_to: validReplyTo ? replyTo : undefined,
      subject: subject.replace(/\s+/g, " "),
      text,
      attachments,
    }),
  });
  if (!res.ok) throw new Error(`Resend HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
