const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export async function sendContactNotification({
  name,
  email,
  company,
  subject,
  message,
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  const to = process.env.MAIL_TO;
  if (!apiKey || !from || !to) {
    console.warn(
      "Email not configured — set RESEND_API_KEY, RESEND_FROM and MAIL_TO.",
    );
    return;
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeCompany = escapeHtml(company);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: email,
      subject: `New message: ${subject}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:32px;background:#f8faff;border-radius:12px;">
          <h2 style="color:#2563eb;">New contact message</h2>
          <p>From your Mannai360 website</p>
          <table style="width:100%;font-size:14px;">
            <tr><td><strong>Name</strong></td><td>${safeName}</td></tr>
            <tr><td><strong>Email</strong></td><td>${safeEmail}</td></tr>
            ${company ? `<tr><td><strong>Company</strong></td><td>${safeCompany}</td></tr>` : ""}
            <tr><td><strong>Subject</strong></td><td>${safeSubject}</td></tr>
          </table>
          <h3>Message</h3>
          <p style="white-space:pre-wrap;">${safeMessage}</p>
          <p>Reply directly to this email to respond to ${safeName}.</p>
        </div>`,
    }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw Error(
      `Resend failed (${response.status}): ${error.message || "Unknown error"}`,
    );
  }
  console.log(`Contact email accepted by Resend for ${to}`);
}
