const nodemailer = require('nodemailer');

// Lazy-load Twilio to avoid crash if not configured
let twilioClient = null;
const getTwilio = () => {
  if (!twilioClient && process.env.TWILIO_ACCOUNT_SID) {
    twilioClient = require('twilio')(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  }
  return twilioClient;
};

// Email transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

/**
 * Send SMS via Twilio
 */
const sendSMS = async (to, message) => {
  const client = getTwilio();
  if (!client) {
    console.warn('⚠️  Twilio not configured. SMS skipped:', message);
    return { success: false, reason: 'not_configured' };
  }
  try {
    const result = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to
    });
    return { success: true, sid: result.sid };
  } catch (err) {
    console.error('SMS send error:', err.message);
    return { success: false, error: err.message };
  }
};

/**
 * Send Email via SMTP
 */
const sendEmail = async ({ to, subject, html, text }) => {
  if (!process.env.SMTP_USER) {
    console.warn('⚠️  Email not configured. Email skipped:', subject);
    return { success: false, reason: 'not_configured' };
  }
  try {
    const info = await transporter.sendMail({
      from: `"SOS Safety App" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html
    });
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error('Email send error:', err.message);
    return { success: false, error: err.message };
  }
};

/**
 * Send SOS alert to all trusted contacts
 */
const notifyTrustedContacts = async (user, alert, locationUrl) => {
  const results = [];

  for (const contact of user.trustedContacts) {
    const message = `🚨 EMERGENCY ALERT!\n${user.name} has triggered an SOS.\nMessage: ${user.sosMessage}\nLive Location: ${locationUrl}\nTime: ${new Date().toLocaleString()}\n\nPlease respond immediately or call emergency services.`;

    if (contact.notifyBySms && contact.phone) {
      const smsResult = await sendSMS(contact.phone, message);
      results.push({ contact: contact._id, method: 'sms', ...smsResult });
    }

    if (contact.notifyByEmail && contact.email) {
      const emailResult = await sendEmail({
        to: contact.email,
        subject: `🚨 EMERGENCY: ${user.name} needs help!`,
        html: buildSOSEmailHtml(user, alert, locationUrl),
        text: message
      });
      results.push({ contact: contact._id, method: 'email', ...emailResult });
    }
  }

  return results;
};

const buildSOSEmailHtml = (user, alert, locationUrl) => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f5f5f5; padding: 20px;">
  <div style="background: #d32f2f; color: white; padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
    <h1 style="margin: 0; font-size: 32px;">🚨 EMERGENCY ALERT</h1>
    <p style="margin: 10px 0 0; font-size: 18px;">Immediate Attention Required</p>
  </div>
  <div style="background: white; padding: 30px; border-radius: 0 0 8px 8px;">
    <h2 style="color: #d32f2f;">${user.name} needs help!</h2>
    <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Trigger:</strong> ${alert.triggerMethod}</p>
    <p><strong>Message:</strong> ${user.sosMessage}</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${locationUrl}" style="background: #d32f2f; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-size: 18px; font-weight: bold;">
        📍 View Live Location
      </a>
    </div>
    <p style="color: #666; font-size: 14px;">If you believe there is immediate danger, please call emergency services (911 or local equivalent) immediately.</p>
  </div>
</body>
</html>
`;

module.exports = { sendSMS, sendEmail, notifyTrustedContacts };
