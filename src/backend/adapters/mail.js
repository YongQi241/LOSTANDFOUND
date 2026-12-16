import nodemailer from 'nodemailer';
import { ensure } from '../shared/errors.js';

const brevoEndpoint = 'https://api.brevo.com/v3/smtp/email';

export class MailAdapter {
  constructor(env = process.env, fetchImpl = globalThis.fetch) {
    this.mode = env.MAIL_TRANSPORT || 'smtp';
    this.fetch = fetchImpl;
    this.apiKey = env.BREVO_API_KEY?.trim();
    this.brevoSender = env.BREVO_SENDER_EMAIL?.trim();
    this.brevoSenderName = env.BREVO_SENDER_NAME?.trim() || 'LostAndFound';
    this.from = env.SMTP_FROM;
    this.ready = this.mode === 'smtp' && Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && this.from);
    if (this.ready) this.transport = nodemailer.createTransport({
      host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 587), secure: env.SMTP_SECURE === 'true',
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      connectionTimeout: 10000, socketTimeout: 10000,
    });
  }
  async schoolDecision(request) {
    const subject = 'LOSTANDFOUND: school request decision';
    const text = `Request ${request.request_id}: ${request.status}.\n${request.rejection_reason || ''}`;
    if (this.mode === 'brevo') {
      ensure(this.apiKey && this.brevoSender, 503, 'BREVO_NOT_CONFIGURED');
      const response = await this.fetch(brevoEndpoint, {
        method: 'POST',
        headers: { 'api-key': this.apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: { email: this.brevoSender, name: this.brevoSenderName },
          to: [{ email: request.contact_email }],
          subject,
          textContent: text,
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      });
      await response.body?.cancel();
      ensure(response.status === 201, 502, 'BREVO_SEND_FAILED');
      return;
    }
    ensure(this.mode === 'smtp', 503, 'MAIL_TRANSPORT_INVALID');
    ensure(this.ready, 503, 'SMTP_NOT_CONFIGURED');
    await this.transport.sendMail({ from: this.from, to: request.contact_email, subject, text });
  }
}
