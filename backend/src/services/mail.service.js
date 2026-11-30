const nodemailer = require('nodemailer');
const crypto = require('crypto');

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function makePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(8);
  return [...bytes].map((b) => chars[b % chars.length]).join('');
}

const isMailReady = () => !!(process.env.RESEND_API_KEY || (process.env.SMTP_USER && process.env.SMTP_PASS));

const getTransporter = () => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  const port = Number(process.env.SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: port,
    secure: port === 465,
    connectionTimeout: 4000, // 4-second timeout to prevent hanging on Render Free Tier
    greetingTimeout: 4000,
    socketTimeout: 4000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

async function sendPasswordMail(email, password) {
  const appUrl = process.env.FRONTEND_URL || process.env.APP_URL || `http://localhost:${process.env.PORT || 3003}`;
  const link = `${appUrl}/user.html`;

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <h2 style="color: #0f6b63;">Interview Test Invitation</h2>
      <p>Hello,</p>
      <p>You have been invited to take the interview test. Below are your login credentials:</p>
      <div style="background-color: #f5f6f8; padding: 15px; border-radius: 6px; text-align: center; margin: 20px 0;">
        <span style="font-size: 24px; font-weight: bold; letter-spacing: 3px; color: #0b514b;">${password}</span>
      </div>
      <p>Click below to open the test portal, enter your name and this password to begin:</p>
      <p style="text-align: center; margin: 25px 0;">
        <a href="${link}" style="background-color: #0f6b63; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Open Test Portal</a>
      </p>
      <p style="font-size: 13px; color: #777;">* Note: This password is valid for one test attempt only.</p>
    </div>
  `;

  // 1. If RESEND_API_KEY is configured (Uses HTTPS Port 443 - Never blocked on Render Free Tier)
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
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Resend API failed with status ${response.status}`);
    }
    return;
  }

  // 2. Default SMTP Transporter
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error('SMTP credentials are not configured in .env');
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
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
