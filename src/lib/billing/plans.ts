export interface PricingPlan {
  id: 'free' | 'pro' | 'business';
  name: string;
  price: number;
  ticketsLimit: number; // monthly ticket limit
  teamLimit: number; // max team members allowed
  aiQuality: 'basic' | 'advanced' | 'enterprise';
  features: string[];
  description: string;
  popular?: boolean;
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    ticketsLimit: 50,
    teamLimit: 1,
    aiQuality: 'basic',
    description: 'Perfect for exploring PinkSupport autopilot capabilities.',
    features: [
      'Up to 50 tickets / month',
      'Basic AI Autopilot responses',
      '1 Team member',
      'Community support',
    ]
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 29,
    ticketsLimit: 500,
    teamLimit: 5,
    aiQuality: 'advanced',
    popular: true,
    description: 'Great for growing teams looking to automate customer inquiries.',
    features: [
      'Up to 500 tickets / month',
      'Advanced AI responses & checklists',
      'Up to 5 Team members',
      'Live dashboard & analytics charts',
      'Email alerts & notifications',
    ]
  },
  {
    id: 'business',
    name: 'Business',
    price: 99,
    ticketsLimit: Infinity,
    teamLimit: Infinity,
    aiQuality: 'enterprise',
    description: 'For companies scaling operations requiring custom SLA bounds.',
    features: [
      'Unlimited tickets & logs',
      'Enterprise-grade AI translation & matching',
      'Unlimited Team members & roles',
      'Single Sign-On (SSO) authentication',
      '24/7 dedicated account lead support',
    ]
  }
];
