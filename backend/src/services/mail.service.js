import nodemailer from 'nodemailer';
import config from '../config/index.js';
import logger from '../utils/logger.js';

let transporter;

if (config.env === 'development') {
  // Mock transporter for development — logs emails to console
  transporter = {
    sendMail: async (mailOptions) => {
      logger.info(`[MOCK EMAIL] To: ${mailOptions.to}`);
      logger.info(`[MOCK EMAIL] Subject: ${mailOptions.subject}`);
      logger.info(`[MOCK EMAIL] Body: ${mailOptions.html || mailOptions.text}`);
      return { messageId: 'mock-' + Date.now() };
    },
  };
} else {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });
}

export const sendEmail = async ({ to, subject, html }) => {
  try {
    const result = await transporter.sendMail({
      from: config.smtp.from,
      to,
      subject,
      html,
    });
    logger.info(`Email sent to ${to}: ${result.messageId}`);
    return result;
  } catch (error) {
    logger.error(`Email failed to ${to}: ${error.message}`);
    throw error;
  }
};

export const sendVerificationEmail = async (email, otp) => {
  return sendEmail({
    to: email,
    subject: 'Verify your TestVault account',
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;background:#1a1a2e;color:#e0e0e0;border-radius:12px;">
      <h2 style="color:#00d4ff;margin-bottom:8px;">TestVault</h2>
      <p>Your verification code is:</p>
      <div style="font-size:32px;font-weight:bold;letter-spacing:8px;text-align:center;padding:20px;background:#16213e;border-radius:8px;color:#00d4ff;margin:16px 0;">${otp}</div>
      <p style="font-size:13px;color:#888;">This code expires in 15 minutes.</p>
    </div>`,
  });
};

export const sendPasswordResetEmail = async (email, resetUrl) => {
  return sendEmail({
    to: email,
    subject: 'Reset your TestVault password',
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;background:#1a1a2e;color:#e0e0e0;border-radius:12px;">
      <h2 style="color:#00d4ff;margin-bottom:8px;">TestVault</h2>
      <p>Click the button below to reset your password:</p>
      <div style="text-align:center;margin:24px 0;">
        <a href="${resetUrl}" style="display:inline-block;padding:12px 32px;background:#00d4ff;color:#000;text-decoration:none;border-radius:8px;font-weight:bold;">Reset Password</a>
      </div>
      <p style="font-size:13px;color:#888;">This link expires in 15 minutes. If you didn't request this, ignore this email.</p>
    </div>`,
  });
};

export const sendTesterInviteEmail = async (email, orgName, tempPassword) => {
  return sendEmail({
    to: email,
    subject: `You've been invited to ${orgName} on TestVault`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;background:#1a1a2e;color:#e0e0e0;border-radius:12px;">
      <h2 style="color:#00d4ff;margin-bottom:8px;">TestVault</h2>
      <p>You've been invited to join <strong>${orgName}</strong> as a tester.</p>
      <p>Your temporary password: <code style="background:#16213e;padding:4px 8px;border-radius:4px;color:#00d4ff;">${tempPassword}</code></p>
      <p>Please login and change your password immediately.</p>
    </div>`,
  });
};
