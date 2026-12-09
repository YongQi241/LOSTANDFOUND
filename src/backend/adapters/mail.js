import nodemailer from 'nodemailer';
import { ensure } from '../shared/errors.js';

export class MailAdapter {
  constructor(env = process.env) {
    this.from = env.SMTP_FROM;
    this.ready = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && this.from);
    if (this.ready) this.transport = nodemailer.createTransport({
      host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 587), secure: env.SMTP_SECURE === 'true',
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      connectionTimeout: 10000, socketTimeout: 10000,
    });
  }
  async schoolDecision(request) {
    ensure(this.ready, 503, 'SMTP_NOT_CONFIGURED');
    await this.transport.sendMail({
      from: this.from, to: request.contact_email, subject: 'LOSTANDFOUND: school request decision',
      text: `Request ${request.request_id}: ${request.status}.\n${request.rejection_reason || ''}`,
    });
  }
}
