const nodemailer = require('nodemailer');

module.exports = async (req, res) => {
  // CORS configuration
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email, password, appUrl } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Missing candidate email or password' });
    }

    const smtpUser = process.env.SMTP_USER || 'multiworkwalarec@gmail.com';
    // Google App Passwords work best when spaces are stripped
    const smtpPass = (process.env.SMTP_PASS || 'fnxu hvje awlh ofdh').replace(/\s+/g, '');

    // Vercel does NOT block ports 465 or 587!
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      connectionTimeout: 10000,
      socketTimeout: 10000,
    });

    const portalBase = (appUrl || req.headers.origin || 'https://interview-assessment-frontend.vercel.app').replace(/\/$/, '');
    const portalLink = `${portalBase}/user.html`;

    await transporter.sendMail({
      from: `"MultiWorkWala Recruitment" <${smtpUser}>`,
      to: email,
      subject: 'Interview Assessment Invitation - MultiWorkWala',
      text: `Dear Candidate,\n\nYou have been invited to complete the Technical Screening Assessment for MultiWorkWala.\n\nYour One-Time Access Password: ${password}\nAssessment Portal: ${portalLink}\n\nInstructions:\n1. Open the portal link above.\n2. Enter your full name and the one-time access password.\n3. The test includes 6 sections: Aptitude, Python, Machine Learning, RAG/AI, Web/APIs, and a Coding Round.\n\nBest regards,\nMultiWorkWala Recruitment Operations`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin: 0; padding: 20px 0; background-color: #f4f6f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #2d3748;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <table width="600" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;">
                  <tr>
                    <td style="background-color: #0f6b63; padding: 28px 32px;">
                      <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 700;">MultiWorkWala Assessment Portal</h1>
                      <p style="margin: 6px 0 0; color: #e6f4f1; font-size: 14px;">Technical Candidate Screening & Evaluation</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 32px;">
                      <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #2d3748;">Dear Candidate,</p>
                      <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #4a5568;">
                        You have been shortlisted to take the <strong>Technical Assessment</strong> at MultiWorkWala. Below are your unique, one-time assessment credentials:
                      </p>
                      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 24px 0;">
                        <tr>
                          <td align="center" style="background-color: #f7fafc; border: 2px dashed #0f6b63; border-radius: 8px; padding: 20px;">
                            <span style="display: block; font-size: 12px; font-weight: 700; color: #718096; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 6px;">Your One-Time Access Password</span>
                            <span style="display: block; font-size: 28px; font-weight: 800; color: #0f6b63; letter-spacing: 3px; font-family: 'Courier New', Courier, monospace;">${password}</span>
                          </td>
                        </tr>
                      </table>
                      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 30px 0 20px;">
                        <tr>
                          <td align="center">
                            <a href="${portalLink}" style="background-color: #0f6b63; color: #ffffff; padding: 14px 32px; font-size: 16px; font-weight: 600; text-decoration: none; border-radius: 6px; display: inline-block;">Start Assessment Portal</a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color: #f7fafc; padding: 20px 32px; border-top: 1px solid #e2e8f0;">
                      <p style="margin: 0 0 6px; font-size: 12px; font-weight: 600; color: #4a5568;">MultiWorkWala Pvt. Ltd. | Recruitment Operations</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    });

    console.log(`[VERCEL-MAIL] Email successfully delivered to ${email} via Gmail SMTP.`);
    return res.status(200).json({
      ok: true,
      emailSent: true,
      message: `Password successfully emailed to ${email} via Google Gmail!`,
    });
  } catch (err) {
    console.error('[VERCEL-MAIL] Delivery error:', err.message);
    return res.status(500).json({
      ok: false,
      error: `Gmail delivery error: ${err.message}`,
    });
  }
};
