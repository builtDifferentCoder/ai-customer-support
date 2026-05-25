import { Resend } from 'resend';

// Use the API key provided in the system settings / env, falling back to the user's provided key
export const resend = new Resend(process.env.RESEND_API_KEY || 're_6KCkU5QJ_N1kmk524RY1txrNDEhaiqVvU');
