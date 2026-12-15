import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { dbExecute, newId } from '@/lib/db';
import { escapeHtml } from '@/lib/security/rate-limit';

export interface SendCrmEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
  relatedType?: string;
  relatedId?: string;
  sentBy?: string | null;
}

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'smtp' | 'unconfigured';
  error?: string;
}

export function getConfiguredEmailProvider(): 'resend' | 'smtp' | 'unconfigured' {
  if (process.env.RESEND_API_KEY) return 'resend';
  if (process.env.SMTP_USER && process.env.SMTP_PASS) return 'smtp';
  return 'unconfigured';
}

export async function sendCrmEmail(input: SendCrmEmailInput): Promise<EmailSendResult> {
  const provider = getConfiguredEmailProvider();
  const fromName = process.env.SMTP_FROM_NAME || 'IgniteX Solutions';
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ||
    process.env.SMTP_FROM_EMAIL ||
    process.env.SMTP_USER ||
    'contact@ignitexsolution.com';

  if (provider === 'unconfigured') {
    await dbExecute(
      `INSERT INTO email_logs (id, provider, recipient, subject, status, error_message, related_type, related_id, sent_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        newId(),
        'unconfigured',
        input.to,
        input.subject,
        'skipped',
        'No email provider credentials configured (RESEND_API_KEY or SMTP_USER/SMTP_PASS)',
        input.relatedType ?? null,
        input.relatedId ?? null,
        input.sentBy ?? null,
      ]
    );
    return { sent: false, provider: 'unconfigured', error: 'Email provider not configured' };
  }

  try {
    if (provider === 'resend') {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const { error } = await resend.emails.send({
        from: `${fromName} <${fromEmail}>`,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      if (error) {
        throw new Error(error.message);
      }
    } else {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      await transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
    }

    await dbExecute(
      `INSERT INTO email_logs (id, provider, recipient, subject, status, related_type, related_id, sent_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        newId(),
        provider,
        input.to,
        input.subject,
        'sent',
        input.relatedType ?? null,
        input.relatedId ?? null,
        input.sentBy ?? null,
      ]
    );

    return { sent: true, provider };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Email delivery error';
    await dbExecute(
      `INSERT INTO email_logs (id, provider, recipient, subject, status, error_message, related_type, related_id, sent_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        newId(),
        provider,
        input.to,
        input.subject,
        'failed',
        message,
        input.relatedType ?? null,
        input.relatedId ?? null,
        input.sentBy ?? null,
      ]
    );
    return { sent: false, provider, error: message };
  }
}

export function buildEnquiryAckEmail(params: {
  name: string;
  enquiryCode: string;
  service: string;
}): string {
  const safeName = escapeHtml(params.name);
  const safeCode = escapeHtml(params.enquiryCode);
  const safeService = escapeHtml(params.service);
  return `
    <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; background: #ffffff;">
      <div style="background: #0f172a; color: #ffffff; padding: 24px 28px;">
        <h1 style="margin: 0; font-size: 20px; font-weight: 700;">IgniteX Solutions</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #cbd5e1;">Enquiry Confirmation • Reference ${safeCode}</p>
      </div>
      <div style="padding: 28px; color: #1e293b; font-size: 15px; line-height: 1.6;">
        <p style="margin-top: 0;">Hi ${safeName},</p>
        <p>Thank you for reaching out to <strong>IgniteX Solutions</strong> regarding <strong>${safeService}</strong>.</p>
        <p>Your enquiry has been logged in our system under reference <strong>${safeCode}</strong>. A specialist from our team will review your requirements and respond shortly.</p>
        <p style="margin-bottom: 0;">Warm regards,<br/><strong>IgniteX Solutions Team</strong><br/>Bistupur, Jamshedpur • +91 8935860306</p>
      </div>
    </div>
  `;
}

export function buildAdminLeadAlertEmail(params: {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  service: string;
  sourcePage?: string | null;
  leadCode: string;
}): string {
  return `
    <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; background: #ffffff;">
      <div style="background: #1d4ed8; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">New Website Lead Captured (${escapeHtml(params.leadCode)})</h2>
      </div>
      <div style="padding: 24px; color: #0f172a; font-size: 14px; line-height: 1.6;">
        <p><strong>Name:</strong> ${escapeHtml(params.name)}</p>
        <p><strong>Company:</strong> ${escapeHtml(params.company || '—')}</p>
        <p><strong>Email:</strong> ${escapeHtml(params.email)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(params.phone || '—')}</p>
        <p><strong>Service:</strong> ${escapeHtml(params.service)}</p>
        <p><strong>Source Page:</strong> ${escapeHtml(params.sourcePage || '/')}</p>
      </div>
    </div>
  `;
}
