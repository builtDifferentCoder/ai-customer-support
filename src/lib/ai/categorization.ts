import { geminiFlashModel } from './gemini-client';
import { CATEGORIZATION_PROMPT } from './prompts/categorization';
import { aiConfig } from './config';

export async function categorizeTicketWithAI(title: string, description: string): Promise<string> {
  if (!aiConfig.apiKey) {
    return getFallbackCategory(title, description);
  }

  try {
    const prompt = CATEGORIZATION_PROMPT
      .replace('{subject}', title)
      .replace('{description}', description);

    const result = await geminiFlashModel.generateContent(prompt);
    const category = result.response.text().trim();
    
    const validCategories = ['Billing', 'Technical', 'Feature', 'Account', 'Other'];
    const matched = validCategories.find(c => category.toLowerCase().includes(c.toLowerCase()));
    
    return matched || 'Other';
  } catch (error) {
    console.error('AI categorization helper error:', error);
    return getFallbackCategory(title, description);
  }
}

function getFallbackCategory(title: string, description: string): string {
  const content = `${title} ${description}`.toLowerCase();
  if (content.includes('refund') || content.includes('charge') || content.includes('billing') || content.includes('invoice') || content.includes('payment') || content.includes('subscription')) {
    return 'Billing';
  }
  if (content.includes('bug') || content.includes('error') || content.includes('crash') || content.includes('broken') || content.includes('timeout') || content.includes('fail') || content.includes('defect')) {
    return 'Technical';
  }
  if (content.includes('feature') || content.includes('request') || content.includes('add support') || content.includes('would be nice') || content.includes('suggestion') || content.includes('want')) {
    return 'Feature';
  }
  if (content.includes('login') || content.includes('password') || content.includes('account') || content.includes('reset') || content.includes('profile')) {
    return 'Account';
  }
  return 'Other';
}
