const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('password123', 10);
  const agentPassword = await bcrypt.hash('password123', 10);

  // Clean existing data
  await prisma.message.deleteMany({});
  await prisma.ticket.deleteMany({});
  await prisma.user.deleteMany({});

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'admin',
      password: adminPassword,
      emailVerified: new Date(),
    },
  });

  const agent = await prisma.user.upsert({
    where: { email: 'agent@example.com' },
    update: {},
    create: {
      email: 'agent@example.com',
      name: 'Agent User',
      role: 'agent',
      password: agentPassword,
      emailVerified: new Date(),
    },
  });

  console.log('Seeded users:', { admin, agent });

  // Add some mock tickets
  const ticket1 = await prisma.ticket.create({
    data: {
      title: 'Login issue with mobile app',
      description: 'Customer cannot log in using the Android application. Gets error 500.',
      status: 'open',
      priority: 'high',
      category: 'technical',
      customerEmail: 'customer1@example.com',
      assignedToUserId: agent.id,
      messages: {
        create: [
          {
            content: 'Hello, I cannot log in to the app. Please help!',
            sender: 'customer',
          }
        ]
      }
    }
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      title: 'Refund request for billing overcharge',
      description: 'Customer was charged twice for the monthly subscription.',
      status: 'in-progress',
      priority: 'medium',
      category: 'billing',
      customerEmail: 'customer2@example.com',
      assignedToUserId: admin.id,
      messages: {
        create: [
          {
            content: 'I see two charges of $29 on my bank statement. Please refund one.',
            sender: 'customer',
          },
          {
            content: 'I am looking into this billing issue and will process the refund shortly.',
            sender: 'admin',
          }
        ]
      }
    }
  });

  console.log('Seeded tickets:', { ticket1, ticket2 });

  // Seed default settings
  const settings = await prisma.systemSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      aiEnabled: true,
      aiMockMode: false,
      businessHours: '09:00 - 17:00',
    },
  });
  console.log('Seeded settings:', settings);

  // Clean existing articles
  await prisma.article.deleteMany({});

  // Seed popular articles
  const article1 = await prisma.article.create({
    data: {
      title: 'Configuring Webhook Listeners for Ticket Triggers',
      content: 'Webhooks allow you to build or set up integrations which subscribe to certain events on PinkSupport. When one of those events is triggered, we will send a HTTP POST payload to the webhook configured URL. To configure webhooks:\n\n1. Go to Settings > Webhooks.\n2. Click "Add Webhook".\n3. Enter your destination endpoint URL (e.g. `https://your-domain.com/webhooks`).\n4. Select the event triggers (e.g. `ticket.created`, `ticket.resolved`).\n5. Copy the signing secret key to verify payloads in your backend code.',
      category: 'API & Developer Tools',
      views: 342,
    },
  });

  const article2 = await prisma.article.create({
    data: {
      title: 'How to Reset Your Account Two-Factor Authentication',
      content: 'If you have lost access to your multi-factor authentication (MFA) device or authenticator app, follow these steps to regain access:\n\n1. Contact your workspace administrator to request a 2FA reset.\n2. The administrator will navigate to Team Settings, locate your profile, and select "Reset 2FA".\n3. Upon reset, you will be prompted to scan a new QR code on your next login screen.\n4. If you are the sole administrator and have lost access, please contact PinkSupport support at billing@pinksupport.com with proof of identity.',
      category: 'Getting Started',
      views: 289,
    },
  });

  const article3 = await prisma.article.create({
    data: {
      title: 'Updating Your Corporate Billing Method & Tax ID',
      content: 'To update your billing profile, payment cards, or company tax identifier (VAT/GST):\n\n1. Navigate to the Billing dashboard.\n2. In the Payment Methods tab, click "Edit Payment Method".\n3. Enter your credit card or invoice details.\n4. To add your Tax Identification number, scroll down to Billing Profile, enter your Tax ID, and click "Save Details". All future invoices will automatically display this identifier.',
      category: 'Billing & Subscriptions',
      views: 198,
    },
  });

  const article4 = await prisma.article.create({
    data: {
      title: 'AI Support Auto-Pilot Rule Set Configuration',
      content: 'PinkSupport AI Autopilot uses Gemini to automate responses to customers. To configure autopilot parameters:\n\n1. Navigate to Settings > AI Autopilot.\n2. Toggle "Enable AI Autopilot" to enable auto-categorization and response draft suggestions.\n3. Customize your AI System Directive prompt to change how the bot interacts.\n4. Set up safety guardrails to escalate conversations automatically (e.g. detecting high negative sentiment, or disputes exceeding specific pricing amounts).',
      category: 'API & Developer Tools',
      views: 512,
    },
  });

  console.log('Seeded articles:', [article1, article2, article3, article4]);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

