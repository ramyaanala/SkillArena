const axios = require('axios');
const nodemailer = require('nodemailer');

/**
 * Generate responsive branded HTML email template for OTP
 */
const getOtpHtmlContent = (name, otp) => {
  return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 580px; margin: auto; padding: 32px 24px; background: #0f172a; border-radius: 16px; border: 1px solid #1e293b; color: #f8fafc;">
      <div style="text-align: center; margin-bottom: 24px;">
        <div style="display: inline-block; padding: 12px 18px; border-radius: 12px; background: linear-gradient(135deg, #6366f1, #10b981); color: #ffffff; font-size: 24px; font-weight: bold;">
          🏆 SkillArena
        </div>
        <h2 style="color: #ffffff; margin-top: 16px; font-size: 22px;">Email Verification Code</h2>
        <p style="color: #94a3b8; font-size: 14px; margin-top: 4px;">Welcome to SkillArena, ${name}!</p>
      </div>

      <div style="background: #020617; border-radius: 12px; border: 1px solid #334155; padding: 24px; text-align: center; margin: 24px 0;">
        <p style="color: #cbd5e1; font-size: 13px; margin: 0 0 12px 0; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Your One-Time Registration OTP</p>
        <div style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #38bdf8; font-family: monospace;">
          ${otp}
        </div>
        <p style="color: #ef4444; font-size: 12px; margin-top: 12px; margin-bottom: 0;">⏱️ Valid for 10 minutes only</p>
      </div>

      <div style="padding: 16px; background: rgba(16, 185, 129, 0.08); border-radius: 8px; border: 1px solid rgba(16, 185, 129, 0.2); margin-bottom: 24px;">
        <p style="color: #34d399; font-size: 13px; margin: 0; font-weight: 600;">🎁 Welcome Bonus Included</p>
        <p style="color: #94a3b8; font-size: 12px; margin: 4px 0 0 0;">Upon completing registration, ₹100 starter wallet credits will be immediately added to your balance.</p>
      </div>

      <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
        Sent via Brevo • If you did not request this verification code, you can safely ignore this email.
      </p>
    </div>
  `;
};

/**
 * Send email using Brevo REST API v3
 */
const sendViaBrevoApi = async (toEmail, subject, htmlContent, name) => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL || process.env.BREVO_FROM_EMAIL || 'noreply@skillarena.com';
  const senderName = process.env.BREVO_SENDER_NAME || 'SkillArena Portal';

  const payload = {
    sender: {
      name: senderName,
      email: senderEmail.replace(/^.*<|>.*$/g, '').trim(),
    },
    to: [
      {
        email: toEmail,
        name: name,
      },
    ],
    subject: subject,
    htmlContent: htmlContent,
  };

  const response = await axios.post('https://api.brevo.com/v3/smtp/email', payload, {
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
  });

  return {
    success: true,
    messageId: response.data?.messageId,
  };
};

/**
 * Real-time Brevo OTP Email Dispatcher
 */
const sendOtpEmail = async (toEmail, otp, name = 'Student') => {
  try {
    if (process.env.BREVO_API_KEY) {
      return await sendViaBrevoApi(
        toEmail,
        `Your SkillArena Verification Code: ${otp}`,
        getOtpHtmlContent(name, otp),
        name
      );
    }

    console.error('Brevo API key missing in server/.env');
    return {
      success: false,
      error: 'Email service is not configured. Please add your Brevo API key to server/.env',
    };
  } catch (error) {
    const errorDetail = error.response?.data?.message || error.message;
    console.error('Brevo Delivery Error:', errorDetail);
    return {
      success: false,
      error: errorDetail,
    };
  }
};

/**
 * General Notification Email via Brevo
 */
const sendNotificationEmail = async (toEmail, subject, htmlContent, name = 'Administrator') => {
  try {
    if (process.env.BREVO_API_KEY) {
      return await sendViaBrevoApi(toEmail, subject, htmlContent, name);
    }
    return { success: false, error: 'Brevo not configured' };
  } catch (error) {
    console.error('Brevo Notification Error:', error.response?.data || error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendOtpEmail,
  sendNotificationEmail,
};
