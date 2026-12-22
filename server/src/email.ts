import { APP_URL, isProduction } from './env.ts';

export interface Email {
  to: string;
  subject: string;
  /** Plain text only, because it can contain titles from job ads. */
  text: string;
  headers?: Record<string, string>;
}

/** Sends one email with Resend. Without a key, it is printed in the terminal instead. */
export async function sendEmail({ to, subject, text, headers }: Email): Promise<void> {
  const key = process.env['RESEND_API_KEY']?.trim();
  if (!key) {
    if (isProduction) throw new Error('RESEND_API_KEY is missing');
    console.log(`\n--- Email to ${to} ---\n${subject}\n\n${text}\n---\n`);
    return;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: process.env['EMAIL_FROM']?.trim() || 'Internship Copilot <onboarding@resend.dev>',
      to: [to],
      subject,
      text,
      headers,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Resend answered HTTP ${response.status}`);
}

export const verifyEmailText = (url: string) =>
  `Welcome to Internship Copilot.

Open this link to confirm your email address:
${url}

The link works for one hour. If you did not sign up at ${APP_URL}, ignore this email.`;

export const resetPasswordText = (url: string) =>
  `Someone asked for a new password for your Internship Copilot account.

Open this link to choose one:
${url}

The link works for one hour. If this was not you, ignore this email. Your password stays the same.`;
