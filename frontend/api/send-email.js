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
      from: `"Interview Assessment Team" <${smtpUser}>`,
      to: email,
      subject: 'Your Interview Test Access Password',
      text: `Hello,\n\nYour password for the interview assessment test: ${password}\n\nOpen ${portalLink}, enter your full name and this password to begin.\n\n* Note: This password is valid for one test attempt only.\n`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; padding: 25px; border: 1px solid #e0e0e0; border-radius: 8px;">
          <h2 style="color: #0f6b63; margin-top: 0;">⚡ Interview Assessment Invitation</h2>
          <p>Hello,</p>
          <p>You have been invited to complete your technical assessment. Below are your one-time access credentials:</p>
          <div style="background-color: #f5f6f8; padding: 18px; border-radius: 6px; text-align: center; margin: 20px 0; border: 1px dashed #0f6b63;">
            <div style="font-size: 13px; color: #666; margin-bottom: 5px;">YOUR ACCESS PASSWORD</div>
            <span style="font-size: 26px; font-weight: bold; letter-spacing: 3px; color: #0b514b;">${password}</span>
          </div>
          <p>Click the link below to open the Candidate Portal, enter your name and this password to start the test:</p>
          <p style="text-align: center; margin: 25px 0;">
            <a href="${portalLink}" style="background-color: #0f6b63; color: white; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Open Candidate Portal</a>
          </p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 25px 0;" />
          <p style="font-size: 12px; color: #888;">* This password is valid for a single assessment submission only. Please ensure a stable internet connection before beginning.</p>
        </div>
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
