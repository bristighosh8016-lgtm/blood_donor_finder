import nodemailer from 'nodemailer';
import type { NotificationRecord } from '../../src/types/blood.ts';
import { formatIndianMobile } from '../../src/data/indiaLocations.ts';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createInAppNotification(params: {
  userId: string;
  recipientLabel: string;
  type: string;
  subject: string;
  message: string;
  relatedRequestId?: string | null;
}): NotificationRecord {
  return {
    id: generateId('ntf'),
    userId: params.userId,
    channel: 'in_app',
    type: params.type,
    recipient: params.recipientLabel,
    subject: params.subject,
    message: params.message,
    relatedRequestId: params.relatedRequestId ?? null,
    isRead: false,
    status: 'Delivered',
    provider: 'Blood Donor Finder In-App Alert',
    createdAt: new Date().toISOString(),
  };
}

export async function dispatchEmailNotification(
  recipientEmail: string,
  subject: string,
  textBody: string,
  userId?: string | null,
  relatedRequestId?: string | null
): Promise<NotificationRecord> {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpFrom =
    process.env.SMTP_FROM?.trim() || 'Blood Donor Finder India <alerts@blooddonorfinder.in>';

  let status: NotificationRecord['status'] = 'Not Configured';
  let provider = 'SMTP not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS)';

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: smtpFrom,
        to: recipientEmail,
        subject,
        text: textBody,
      });
      status = 'Sent';
      provider = `SMTP (${smtpHost})`;
    } catch {
      status = 'Failed';
      provider = `SMTP delivery failed (${smtpHost})`;
    }
  }

  return {
    id: generateId('ntf'),
    userId: userId ?? null,
    channel: 'email',
    type: 'email_dispatch',
    recipient: recipientEmail,
    subject,
    message: textBody,
    relatedRequestId: relatedRequestId ?? null,
    isRead: false,
    status,
    provider,
    createdAt: new Date().toISOString(),
  };
}

export async function dispatchIndianSmsNotification(
  phone10Digits: string,
  message: string,
  userId?: string | null,
  relatedRequestId?: string | null
): Promise<NotificationRecord> {
  const apiKey = process.env.SMS_PROVIDER_API_KEY?.trim();
  const senderId = process.env.SMS_SENDER_ID?.trim() || 'BDFIND';
  const formattedPhone = formatIndianMobile(phone10Digits);

  let status: NotificationRecord['status'] = 'Not Configured';
  let provider = 'Indian SMS not configured (set SMS_PROVIDER_API_KEY)';

  if (apiKey) {
    try {
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'q',
          sender_id: senderId,
          message,
          language: 'english',
          numbers: phone10Digits,
        }),
      });
      if (res.ok) {
        status = 'Sent';
        provider = 'Indian SMS Gateway (Fast2SMS)';
      } else {
        status = 'Failed';
        provider = `Indian SMS Gateway error (${res.status})`;
      }
    } catch {
      status = 'Failed';
      provider = 'Indian SMS Gateway unreachable';
    }
  }

  return {
    id: generateId('ntf'),
    userId: userId ?? null,
    channel: 'sms',
    type: 'sms_dispatch',
    recipient: formattedPhone,
    subject: `SMS Alert (${senderId})`,
    message,
    relatedRequestId: relatedRequestId ?? null,
    isRead: false,
    status,
    provider,
    createdAt: new Date().toISOString(),
  };
}
