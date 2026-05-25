import { PrismaClient } from '@prisma/client';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { loadEnvConfig } from '@next/env';

// Load environmental configuration from .env.local
loadEnvConfig(process.cwd());

const prisma = new PrismaClient();

const CATEGORIZATION_PROMPT = `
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

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('Error: GEMINI_API_KEY is not defined in .env.local');
    process.exit(1);
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  console.log('Fetching tickets from database...');
  const tickets = await prisma.ticket.findMany();
  console.log(`Found ${tickets.length} tickets to process.`);

  let updatedCount = 0;

  for (const ticket of tickets) {
    console.log(`Processing ticket: "${ticket.title}" (Current category: ${ticket.category})`);
    
    try {
      const prompt = CATEGORIZATION_PROMPT
        .replace('{subject}', ticket.title)
        .replace('{description}', ticket.description);

      const result = await model.generateContent(prompt);
      const categoryText = result.response.text().trim();
      
      const validCategories = ['Billing', 'Technical', 'Feature', 'Account', 'Other'];
      const matched = validCategories.find(c => categoryText.toLowerCase().includes(c.toLowerCase()));
      const finalCategory = matched || 'Other';

      if (ticket.category !== finalCategory) {
        await prisma.ticket.update({
          where: { id: ticket.id },
          data: { category: finalCategory },
        });
        console.log(`  -> Updated: ${ticket.category} -> ${finalCategory}`);
        updatedCount++;
      } else {
        console.log(`  -> Unchanged: ${ticket.category}`);
      }
    } catch (err) {
      console.error(`  -> Failed to process ticket ${ticket.id}:`, err);
    }
  }

  console.log(`Batch script finished. Updated ${updatedCount} tickets.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
