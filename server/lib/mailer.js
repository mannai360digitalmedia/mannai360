import nodemailer from "nodemailer";
import { config } from "../config.js";

// Transporter — created lazily so missing env vars don't crash startup
let _transporter = null;
function transporter() {
  if (!_transporter) {
    _transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS, // Gmail App Password
      },
    });
  }
  return _transporter;
}

export async function sendContactNotification({ name, email, company, subject, message }) {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) {
    console.warn("Email not configured — skipping notification. Set MAIL_USER and MAIL_PASS.");
    return;
  }
  const to = process.env.MAIL_TO || process.env.MAIL_USER;
  await transporter().sendMail({
    from: `"Mannai360 Website" <${process.env.MAIL_USER}>`,
    to,
    replyTo: `"${name}" <${email}>`,
    subject: `New message: ${subject}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:32px;background:#f8faff;border-radius:12px;">
        <h2 style="color:#2563eb;margin-bottom:4px;">New contact message</h2>
        <p style="color:#64748b;margin-top:0;">From your Mannai360 website</p>
        <hr style="border:none;border-top:1px solid #e2eaf7;margin:20px 0"/>
        <table style="width:100%;font-size:14px;color:#1e293b;">
          <tr><td style="padding:8px 0;font-weight:600;width:120px;">Name</td><td>${name}</td></tr>
          <tr><td style="padding:8px 0;font-weight:600;">Email</td><td><a href="mailto:${email}" style="color:#2563eb;">${email}</a></td></tr>
          ${company ? `<tr><td style="padding:8px 0;font-weight:600;">Company</td><td>${company}</td></tr>` : ""}
          <tr><td style="padding:8px 0;font-weight:600;">Subject</td><td>${subject}</td></tr>
        </table>
        <hr style="border:none;border-top:1px solid #e2eaf7;margin:20px 0"/>
        <h3 style="margin-bottom:8px;color:#1e293b;">Message</h3>
        <p style="background:white;padding:20px;border-radius:8px;border:1px solid #e2eaf7;white-space:pre-wrap;color:#475569;">${message}</p>
        <hr style="border:none;border-top:1px solid #e2eaf7;margin:20px 0"/>
        <p style="font-size:12px;color:#94a3b8;">Reply directly to this email to respond to ${name}.</p>
      </div>
    `,
  });
  console.log(`Contact email sent to ${to} — from ${email}`);
}
