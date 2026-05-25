export const CATEGORIZATION_PROMPT = `
Analyze this customer support ticket and categorize it into ONE of these categories:
- Billing: Payment issues, invoices, subscription, refunds
- Technical: Bugs, errors, system not working, crashes  
- Feature Request: New features, improvements, suggestions
- Account: Login issues, profile changes, access problems
- Other: Anything that doesn't fit above

Ticket subject: {subject}
Ticket description: {description}

Return ONLY the category name as a single word: Billing, Technical, Feature, Account, or Other
`;
