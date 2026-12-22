import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { db } from './db.ts';
import { resetPasswordText, sendEmail, verifyEmailText } from './email.ts';
import { APP_URL } from './env.ts';
import { errorMessage } from './http.ts';

const secret = process.env['BETTER_AUTH_SECRET']?.trim();
if (!secret) throw new Error('BETTER_AUTH_SECRET is missing. See server/.env.example.');

/** Our server sets this header itself on every request, so a visitor cannot fake it. */
export const CLIENT_IP_HEADER = 'x-copilot-client-ip';

/** Not awaited, so the response time does not show whether an account exists. */
const sendInBackground = (email: Parameters<typeof sendEmail>[0]) => {
  sendEmail(email).catch((error) => console.error(`Email failed: ${errorMessage(error)}`));
};

export const auth = betterAuth({
  appName: 'Internship Copilot',
  baseURL: APP_URL,
  basePath: '/api/auth',
  secret,
  database: prismaAdapter(db, { provider: 'postgresql' }),
  // Our tables use automatic numbers as IDs.
  advanced: { database: { generateId: 'serial' }, ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    // Also means that sign-up never reveals whether an address already has an account.
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) =>
      sendInBackground({ to: user.email, subject: 'Choose a new password', text: resetPasswordText(url) }),
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) =>
      sendInBackground({ to: user.email, subject: 'Confirm your email address', text: verifyEmailText(url) }),
  },
  user: {
    deleteUser: {
      enabled: true,
      // The database deletes the user's jobs, sessions and password together with the user.
      afterDelete: async (user) => {
        await db.verification.deleteMany({ where: { value: user.id } });
      },
    },
  },
  rateLimit: {
    enabled: true,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 5 },
      '/request-password-reset': { window: 60, max: 3 },
      '/send-verification-email': { window: 60, max: 3 },
      '/delete-user': { window: 60, max: 5 },
    },
  },
  // We do not use these. Names are changed through our own API, which checks them.
  disabledPaths: ['/update-user', '/change-email'],
  hooks: {
    before: createAuthMiddleware(async ({ path, body }) => {
      if (path === '/sign-up/email' && String(body?.name ?? '').length > 60) {
        throw new APIError('BAD_REQUEST', { message: 'Name is too long' });
      }
      // Without this, a recent session would be enough to delete the account.
      if (path === '/delete-user' && !body?.password) {
        throw new APIError('BAD_REQUEST', { message: 'Password is required' });
      }
    }),
  },
});
