import { resend } from './resend';

export async function sendVerificationEmail(email: string, name: string, code: string) {
  const subject = 'Verify your PinkSupport Account';
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #db2777; text-align: center;">Welcome to PinkSupport</h2>
      <p>Hi ${name},</p>
      <p>Thank you for signing up! Please verify your email by entering the following 6-digit verification code:</p>
      <div style="text-align: center; margin: 30px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #db2777; background: #fdf2f8; padding: 10px 20px; border-radius: 6px; border: 1px dashed #f472b6;">
          ${code}
        </span>
      </div>
      <p>This verification code expires in 24 hours.</p>
      <p>Best regards,<br/>The PinkSupport Team</p>
    </div>
  `;

  // Always log to console for development verification
  console.log('\n======================================');
  console.log('📬 --- OUTGOING EMAIL (VERIFICATION) ---');
  console.log(`TO:      ${email}`);
  console.log(`SUBJECT: ${subject}`);
  console.log(`CODE:    ${code}`);
  console.log('======================================\n');

  try {
    const response = await resend.emails.send({
      from: 'PinkSupport <onboarding@resend.dev>',
      to: email,
      subject,
      html,
    });
    if (response.error) {
      console.error('Resend API Error (verification email):', response.error);
      throw new Error(`Resend email delivery failed: ${response.error.message || 'Unknown Resend API error'}`);
    }
    return response.data;
  } catch (error) {
    console.error('Failed to send verification email via Resend:', error);
    throw error;
  }
}

export async function sendPasswordResetEmail(email: string, name: string, token: string) {
  const nextAuthUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const resetLink = `${nextAuthUrl}/reset-password?token=${token}`;
  const subject = 'Reset your PinkSupport Password';
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #db2777; text-align: center;">Reset Your Password</h2>
      <p>Hi ${name},</p>
      <p>We received a request to reset your PinkSupport account password. Click the button below to choose a new password:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetLink}" style="background-color: #db2777; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
          Reset Password
        </a>
      </div>
      <p>If you did not request this, you can safely ignore this email.</p>
      <p>This link is valid for 1 hour.</p>
      <p>Best regards,<br/>The PinkSupport Team</p>
    </div>
  `;

  // Always log to console for development verification
  console.log('\n======================================');
  console.log('📬 --- OUTGOING EMAIL (PASSWORD RESET) ---');
  console.log(`TO:      ${email}`);
  console.log(`SUBJECT: ${subject}`);
  console.log(`LINK:    ${resetLink}`);
  console.log('======================================\n');

  try {
    const response = await resend.emails.send({
      from: 'PinkSupport <onboarding@resend.dev>',
      to: email,
      subject,
      html,
    });
    if (response.error) {
      console.error('Resend API Error (password reset email):', response.error);
      throw new Error(`Resend email delivery failed: ${response.error.message || 'Unknown Resend API error'}`);
    }
    return response.data;
  } catch (error) {
    console.error('Failed to send password reset email via Resend:', error);
    throw error;
  }
}

export async function sendAssignmentEmail(email: string, name: string, ticketId: string, ticketTitle: string) {
  const nextAuthUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const ticketLink = `${nextAuthUrl}/tickets/${ticketId}`;
  const subject = `[PinkSupport] Ticket Assigned: #${ticketId.substring(0, 8)}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #db2777; text-align: center;">New Ticket Assignment</h2>
      <p>Hi ${name},</p>
      <p>You have been assigned to the following support ticket:</p>
      <div style="background: #fdf2f8; border: 1px solid #fbcfe8; padding: 15px; border-radius: 6px; margin: 20px 0;">
        <strong>Ticket ID:</strong> #${ticketId.substring(0, 8)}<br/>
        <strong>Subject:</strong> ${ticketTitle}
      </div>
      <div style="text-align: center; margin: 20px 0;">
        <a href="${ticketLink}" style="background-color: #db2777; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
          View Ticket Workspace
        </a>
      </div>
      <p>Best regards,<br/>The PinkSupport Team</p>
    </div>
  `;

  console.log('\n======================================');
  console.log('📬 --- OUTGOING EMAIL (ASSIGNMENT) ---');
  console.log(`TO:      ${email}`);
  console.log(`SUBJECT: ${subject}`);
  console.log(`LINK:    ${ticketLink}`);
  console.log('======================================\n');

  try {
    const response = await resend.emails.send({
      from: 'PinkSupport <onboarding@resend.dev>',
      to: email,
      subject,
      html,
    });
    if (response.error) {
      console.error('Resend API Error (assignment email):', response.error);
      throw new Error(`Resend email delivery failed: ${response.error.message || 'Unknown Resend API error'}`);
    }
    return response.data;
  } catch (error) {
    console.error('Failed to send assignment email:', error);
    throw error;
  }
}

export async function sendResolutionEmail(email: string, ticketId: string, ticketTitle: string, resolution: string) {
  const subject = `[PinkSupport] Ticket Resolved: #${ticketId.substring(0, 8)}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #db2777; text-align: center;">Your Ticket Has Been Resolved</h2>
      <p>Hi there,</p>
      <p>We are writing to inform you that your support ticket has been resolved.</p>
      <div style="background: #fdf2f8; border: 1px solid #fbcfe8; padding: 15px; border-radius: 6px; margin: 20px 0;">
        <strong>Ticket Subject:</strong> ${ticketTitle}<br/>
        <strong>Resolution Details:</strong><br/>
        <p style="white-space: pre-wrap; margin-top: 10px; padding: 10px; background: #ffffff; border-radius: 4px; border: 1px solid #e2e8f0;">${resolution}</p>
      </div>
      <p>If you feel this issue has not been fully resolved, you can reopen it at any time by logging in or replying to this email.</p>
      <p>Best regards,<br/>The PinkSupport Team</p>
    </div>
  `;

  console.log('\n======================================');
  console.log('📬 --- OUTGOING EMAIL (RESOLUTION) ---');
  console.log(`TO:      ${email}`);
  console.log(`SUBJECT: ${subject}`);
  console.log(`RESOLUTION: ${resolution}`);
  console.log('======================================\n');

  try {
    const response = await resend.emails.send({
      from: 'PinkSupport <onboarding@resend.dev>',
      to: email,
      subject,
      html,
    });
    if (response.error) {
      console.error('Resend API Error (resolution email):', response.error);
      throw new Error(`Resend email delivery failed: ${response.error.message || 'Unknown Resend API error'}`);
    }
    return response.data;
  } catch (error) {
    console.error('Failed to send resolution email:', error);
    throw error;
  }
}

export async function sendReopenEmail(email: string, name: string, ticketId: string, ticketTitle: string, reason?: string) {
  const nextAuthUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const ticketLink = `${nextAuthUrl}/tickets/${ticketId}`;
  const subject = `[PinkSupport] Ticket Reopened: #${ticketId.substring(0, 8)}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #db2777; text-align: center;">Ticket Has Been Reopened</h2>
      <p>Hi ${name},</p>
      <p>The following support ticket has been reopened:</p>
      <div style="background: #fdf2f8; border: 1px solid #fbcfe8; padding: 15px; border-radius: 6px; margin: 20px 0;">
        <strong>Ticket ID:</strong> #${ticketId.substring(0, 8)}<br/>
        <strong>Subject:</strong> ${ticketTitle}<br/>
        ${reason ? `<strong>Reason:</strong> ${reason}` : ''}
      </div>
      <div style="text-align: center; margin: 20px 0;">
        <a href="${ticketLink}" style="background-color: #db2777; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
          View Ticket Workspace
        </a>
      </div>
      <p>Best regards,<br/>The PinkSupport Team</p>
    </div>
  `;

  console.log('\n======================================');
  console.log('📬 --- OUTGOING EMAIL (REOPENED) ---');
  console.log(`TO:      ${email}`);
  console.log(`SUBJECT: ${subject}`);
  console.log(`REASON:  ${reason || 'None'}`);
  console.log('======================================\n');

  try {
    const response = await resend.emails.send({
      from: 'PinkSupport <onboarding@resend.dev>',
      to: email,
      subject,
      html,
    });
    if (response.error) {
      console.error('Resend API Error (reopen email):', response.error);
      throw new Error(`Resend email delivery failed: ${response.error.message || 'Unknown Resend API error'}`);
    }
    return response.data;
  } catch (error) {
    console.error('Failed to send reopen email:', error);
    throw error;
  }
}

