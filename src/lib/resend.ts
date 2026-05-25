import { Resend } from 'resend';

const apiKey = process.env.RESEND_API_KEY;

if (!apiKey) {
  console.warn('⚠️ WARNING: RESEND_API_KEY is not defined in your environment variables. Email verification and other notification emails will fail.');
}

export const resend = new Resend(apiKey || 're_placeholder_key_please_configure_in_env');

