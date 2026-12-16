import { expect, jest, test } from '@jest/globals';
import { MailAdapter } from '../../src/backend/adapters/mail.js';

const config = {
  MAIL_TRANSPORT: 'brevo',
  BREVO_API_KEY: 'fixture-token',
  BREVO_SENDER_EMAIL: 'sender@example.com',
};
const request = {
  request_id: 'fixture-request',
  status: 'REJECTED',
  rejection_reason: 'Duplicate request',
  contact_email: 'recipient@example.com',
};

test('Brevo accepts a school decision through its transactional HTTPS endpoint', async () => {
  const fetch = jest.fn(async () => Response.json({ messageId: 'fixture' }, { status: 201 }));
  await new MailAdapter(config, fetch).schoolDecision(request);
  const [[url, options]] = fetch.mock.calls;

  expect(url).toBe('https://api.brevo.com/v3/smtp/email');
  expect(options).toMatchObject({ method: 'POST', redirect: 'error', headers: { 'api-key': 'fixture-token' } });
  expect(JSON.parse(options.body)).toEqual({
    sender: { email: 'sender@example.com', name: 'LostAndFound' },
    to: [{ email: 'recipient@example.com' }],
    subject: 'LOSTANDFOUND: school request decision',
    textContent: 'Request fixture-request: REJECTED.\nDuplicate request',
  });
});

test('Brevo HTTP rejection propagates a safe error for the existing integration retry task', async () => {
  const fetch = jest.fn(async () => Response.json({ message: 'provider-only details' }, { status: 429 }));
  await expect(new MailAdapter(config, fetch).schoolDecision(request)).rejects.toMatchObject({
    code: 'BREVO_SEND_FAILED',
  });
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('explicit Brevo mode needs a key and sender before it attempts delivery', async () => {
  const fetch = jest.fn();
  const adapter = new MailAdapter({ ...config, BREVO_SENDER_EMAIL: '' }, fetch);
  await expect(adapter.schoolDecision(request)).rejects.toMatchObject({ code: 'BREVO_NOT_CONFIGURED' });
  expect(fetch).not.toHaveBeenCalled();
});
