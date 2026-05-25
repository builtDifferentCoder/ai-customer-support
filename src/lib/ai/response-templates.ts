export interface ResponseTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  body: string;
}

export const RESPONSE_TEMPLATES: ResponseTemplate[] = [
  {
    id: 'refund-request',
    name: 'Refund Request Procedure',
    category: 'Billing',
    subject: 'Refund Processing Update',
    body: `Hello,

Thank you for reaching out to us. I have reviewed your request regarding a refund. 

I can confirm that we are processing a refund for the amount corresponding to the billing issue. This refund should reflect back on your original payment method in the next 3 to 5 business days.

We apologize for any inconvenience caused. Please let us know if there is anything else we can do to assist you.

Best regards,
[Agent Name]
PinkSupport Team`
  },
  {
    id: 'password-reset',
    name: 'Password Reset Steps',
    category: 'Account',
    subject: 'Resetting Your Password',
    body: `Hello,

I understand you are having trouble logging into your account. Here are the steps to reset your password:

1. Go to the login page and click on the "Forgot Password" link.
2. Enter your registered email address and request a reset link.
3. Check your inbox (and spam folder) for the reset email.
4. Click the link and choose a strong password matching our requirements (at least 8 characters, containing uppercase, lowercase, numbers, and special symbols).

If you continue to experience access issues, please reply directly to this ticket.

Best regards,
[Agent Name]
PinkSupport Team`
  },
  {
    id: 'bug-acknowledgement',
    name: 'Bug Acknowledgement',
    category: 'Technical',
    subject: 'Bug Report Registered',
    body: `Hello,

Thank you for reporting this issue to us. 

I have verified the details and have escalated this to our engineering team as a bug report. They are actively looking into the technical cause and working on deploying a resolution.

We will keep this ticket updated and message you here as soon as we have progress or a fix is live. Thank you for your patience as we resolve this.

Best regards,
[Agent Name]
PinkSupport Team`
  },
  {
    id: 'feature-request',
    name: 'Feature Request Intake',
    category: 'Feature Request',
    subject: 'Feature Request Registered',
    body: `Hello,

Thank you for taking the time to share your feedback and suggestion with us.

I have registered your feature suggestion in our product backlog. Our product development team reviews these requests on a regular basis when planning future updates for PinkSupport.

While we cannot guarantee if or when this feature will be implemented, we greatly appreciate your input as it helps us shape the product.

Best regards,
[Agent Name]
PinkSupport Team`
  },
  {
    id: 'escalation-notice',
    name: 'Tier 2 Escalation Notice',
    category: 'General',
    subject: 'Ticket Escalated for Review',
    body: `Hello,

Thank you for your patience as we look into your inquiry.

To ensure you receive the best help possible, I have escalated your ticket to our senior technical support team (Tier 2). They are reviewing the system configuration and logs and will get back to you with a detailed update shortly.

We appreciate your understanding.

Best regards,
[Agent Name]
PinkSupport Team`
  }
];
