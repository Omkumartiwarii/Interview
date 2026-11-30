const nodemailer = require('nodemailer');
const crypto = require('crypto');

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function makePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(8);
  return [...bytes].map((b) => chars[b % chars.length]).join('');
}

const isMailReady = () => !!(
  process.env.GOOGLE_MAIL_WEBHOOK ||
  process.env.RESEND_API_KEY ||
  process.env.VERCEL_MAIL_URL ||
  (process.env.SMTP_USER && process.env.SMTP_PASS)
);

const getTransporter = () => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  const port = Number(process.env.SMTP_PORT) || 465;
  const pass = String(process.env.SMTP_PASS).replace(/\s+/g, ''); // strip spaces for Google App Password

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: port,
    secure: port === 465,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 5000,
    auth: {
      user: process.env.SMTP_USER.trim(),
      pass: pass,
    },
  });
};

async function sendPasswordMail(email, password) {
  const appUrl = process.env.FRONTEND_URL || process.env.APP_URL || `http://localhost:${process.env.PORT || 3003}`;
  const link = `${appUrl}/user.html`;

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; padding: 25px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <h2 style="color: #0f6b63; margin-top: 0;">⚡ Interview Test Invitation</h2>
      <p>Hello,</p>
      <p>You have been invited to take the interview assessment. Below are your login credentials:</p>
      <div style="background-color: #f5f6f8; padding: 16px; border-radius: 6px; text-align: center; margin: 20px 0; border: 1px dashed #0f6b63;">
        <span style="font-size: 24px; font-weight: bold; letter-spacing: 3px; color: #0b514b;">${password}</span>
      </div>
      <p>Click below to open the test portal, enter your name and this password to begin:</p>
      <p style="text-align: center; margin: 25px 0;">
        <a href="${link}" style="background-color: #0f6b63; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Open Test Portal</a>
      </p>
      <p style="font-size: 13px; color: #777;">* Note: This password is valid for one test attempt only.</p>
    </div>
  `;

  // 1. If Google Apps Script Webhook is configured (Runs directly on Google's Cloud from user's Gmail)
  if (process.env.GOOGLE_MAIL_WEBHOOK) {
    try {
      const resp = await fetch(process.env.GOOGLE_MAIL_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        body: JSON.stringify({
          to: email,
          subject: 'Your interview test login password',
          body: `Your password: ${password}. Open ${link}`,
          html: htmlContent,
        }),
      });
      if (resp.ok) {
        console.log(`[MAIL] Successfully sent to ${email} via Google Apps Script!`);
        return;
      }
      const errText = await resp.text().catch(() => '');
      throw new Error(`Google Apps Script error (${resp.status}): ${errText}`);
    } catch (gErr) {
      console.error('[MAIL] Google Apps Script failure:', gErr.message);
      throw gErr;
    }
  }

  // 2. If Vercel Mail Relay is configured (Vercel has Ports 465/587 open to Gmail!)
  const vercelRelay = process.env.VERCEL_MAIL_URL || (process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL}/api/send-email` : null);
  if (vercelRelay && vercelRelay.startsWith('https://')) {
    try {
      const resp = await fetch(vercelRelay, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, appUrl }),
      });
      if (resp.ok) {
        console.log('[MAIL] Delivered successfully via Vercel Gmail Relay.');
        return;
      }
    } catch (e) {
      console.warn('[MAIL] Vercel relay warning:', e.message);
    }
  }

  // 3. If RESEND_API_KEY is configured
  if (process.env.RESEND_API_KEY) {
    const resendFrom = process.env.MAIL_FROM || 'Interview Team <onboarding@resend.dev>';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [email],
        subject: 'Your interview test login password',
        html: htmlContent,
      }),
    });
    if (response.ok) return;
  }

  // 4. Default Direct SMTP (Works on Localhost or unblocked hosts)
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error('SMTP credentials are not configured in .env');
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM || `"Interview Team" <${process.env.SMTP_USER}>`,
    to: email,
    subject: 'Your interview test login password',
    text: `Hello,\n\nYour password for the interview test: ${password}\n\nOpen ${link}, enter your name and this password to start.\nThis password works for one test attempt only.\n`,
    html: htmlContent,
  });
}

module.exports = {
  sha,
  makePassword,
  isMailReady,
  sendPasswordMail,
};
