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
  const subject = 'Interview Assessment Invitation - MultiWorkWala';

  const plainTextBody = `Dear Candidate,

You have been invited to complete the Technical Screening Assessment for MultiWorkWala.

Your One-Time Access Credentials:
- Access Password: ${password}
- Assessment Portal: ${link}

Instructions:
1. Open the portal link above.
2. Enter your full name and the one-time access password.
3. The test includes General Aptitude, Technical Questions, and a Hands-on Coding Section.
4. Please complete the assessment in one sitting with a stable internet connection.

If you encounter any technical issues, please reply directly to this email (multiworkwalarec@gmail.com).

Best regards,
MultiWorkWala Recruitment Operations
MultiWorkWala Pvt. Ltd.`;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
    </head>
    <body style="margin: 0; padding: 20px 0; background-color: #f4f6f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #2d3748;">
      <table width="100%" border="0" cellspacing="0" cellpadding="0">
        <tr>
          <td align="center">
            <table width="600" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;">
              
              <!-- Header -->
              <tr>
                <td style="background-color: #0f6b63; padding: 28px 32px; text-align: left;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">MultiWorkWala Assessment Portal</h1>
                  <p style="margin: 6px 0 0; color: #e6f4f1; font-size: 14px;">Technical Candidate Screening & Evaluation</p>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td style="padding: 32px;">
                  <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #2d3748;">
                    Dear Candidate,
                  </p>
                  <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #4a5568;">
                    You have been shortlisted to take the <strong>Technical Assessment</strong> at MultiWorkWala. Below are your unique, one-time assessment credentials:
                  </p>

                  <!-- Password Callout Box -->
                  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 24px 0;">
                    <tr>
                      <td align="center" style="background-color: #f7fafc; border: 2px dashed #0f6b63; border-radius: 8px; padding: 20px;">
                        <span style="display: block; font-size: 12px; font-weight: 700; color: #718096; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 6px;">Your One-Time Access Password</span>
                        <span style="display: block; font-size: 28px; font-weight: 800; color: #0f6b63; letter-spacing: 3px; font-family: 'Courier New', Courier, monospace;">${password}</span>
                      </td>
                    </tr>
                  </table>

                  <!-- Instructions -->
                  <div style="background-color: #edf2f7; border-radius: 6px; padding: 16px; margin: 20px 0;">
                    <strong style="color: #2d3748; font-size: 14px; display: block; margin-bottom: 8px;">Important Test Instructions:</strong>
                    <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #4a5568; line-height: 1.6;">
                      <li>The assessment comprises <strong>6 sections</strong>: Aptitude, Python, Machine Learning, RAG/AI, Web/APIs, and a Hands-on Coding Round.</li>
                      <li>This password is valid for <strong>one test attempt only</strong>.</li>
                      <li>Ensure a quiet environment and a stable internet connection before beginning.</li>
                    </ul>
                  </div>

                  <!-- Action Button -->
                  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 30px 0 20px;">
                    <tr>
                      <td align="center">
                        <a href="${link}" style="background-color: #0f6b63; color: #ffffff; padding: 14px 32px; font-size: 16px; font-weight: 600; text-decoration: none; border-radius: 6px; display: inline-block;">Start Assessment Portal</a>
                      </td>
                    </tr>
                  </table>

                  <p style="margin: 20px 0 0; font-size: 13px; color: #718096; line-height: 1.5; word-break: break-all;">
                    Or copy and paste this link into your browser:<br>
                    <a href="${link}" style="color: #0f6b63; text-decoration: underline;">${link}</a>
                  </p>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #f7fafc; padding: 20px 32px; border-top: 1px solid #e2e8f0; text-align: left;">
                  <p style="margin: 0 0 6px; font-size: 12px; font-weight: 600; color: #4a5568;">
                    MultiWorkWala Pvt. Ltd. | Recruitment Operations
                  </p>
                  <p style="margin: 0; font-size: 11px; color: #a0aec0; line-height: 1.4;">
                    This automated email was sent to ${email} regarding your application. If you have questions, contact us at multiworkwalarec@gmail.com.<br>
                    &copy; ${new Date().getFullYear()} MultiWorkWala. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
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
          name: 'MultiWorkWala Recruitment',
          subject: subject,
          body: plainTextBody,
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

  // 2. If Vercel Mail Relay is configured
  const vercelRelay = process.env.VERCEL_MAIL_URL || (process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL}/api/send-email` : null);
  if (vercelRelay && vercelRelay.startsWith('https://')) {
    try {
      const resp = await fetch(vercelRelay, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          appUrl,
          subject,
          html: htmlContent,
        }),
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
    const resendFrom = process.env.MAIL_FROM || 'MultiWorkWala Team <onboarding@resend.dev>';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [email],
        subject: subject,
        html: htmlContent,
        text: plainTextBody,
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
    from: process.env.MAIL_FROM || `"MultiWorkWala Recruitment" <${process.env.SMTP_USER}>`,
    to: email,
    subject: subject,
    text: plainTextBody,
    html: htmlContent,
  });
}

module.exports = {
  sha,
  makePassword,
  isMailReady,
  sendPasswordMail,
};
