import { geminiFlashModel } from './gemini-client';
import { SENTIMENT_PROMPT } from './prompts/sentiment';
import { aiConfig } from './config';

export interface SentimentAnalysisResult {
  sentiment: 'positive' | 'neutral' | 'negative';
  suggestedPriority: 'low' | 'medium' | 'high';
  reason: string;
}

export function getDeterministicSentiment(ticketId: string, title: string, description: string): 'positive' | 'neutral' | 'negative' {
  const content = `${title} ${description}`.toLowerCase();
  const negativeWords = ['error', 'broken', 'fail', 'terrible', 'bad', 'angry', 'cannot', 'refund', 'overcharged', 'issue', 'crash', 'timeout'];
  const positiveWords = ['thank', 'great', 'awesome', 'resolved', 'perfect', 'good', 'happy', 'solved', 'helpful'];

  let negCount = 0;
  let posCount = 0;
  negativeWords.forEach(w => { if (content.includes(w)) negCount++; });
  positiveWords.forEach(w => { if (content.includes(w)) posCount++; });

  if (negCount > posCount) return 'negative';
  if (posCount > negCount) return 'positive';

  let charSum = 0;
  for (let i = 0; i < ticketId.length; i++) {
    charSum += ticketId.charCodeAt(i);
  }
  const mod = charSum % 3;
  if (mod === 0) return 'negative';
  if (mod === 1) return 'positive';
  return 'neutral';
}

export async function analyzeTicketSentiment(
  title: string,
  description: string,
  messagesText: string
): Promise<SentimentAnalysisResult> {
  if (!aiConfig.apiKey) {
    return runFallbackAnalysis(title, description, messagesText);
  }

  try {
    const prompt = SENTIMENT_PROMPT
      .replace('{subject}', title)
      .replace('{description}', description)
      .replace('{messages}', messagesText || 'No messages yet.');

    const result = await geminiFlashModel.generateContent(prompt);
    let text = result.response.text().trim();

    if (text.startsWith('```')) {
      text = text.replace(/^```json\s*/, '').replace(/```$/, '').trim();
    }

    const analysis = JSON.parse(text);
    return {
      sentiment: (analysis.sentiment?.toLowerCase() as 'positive' | 'neutral' | 'negative') || 'neutral',
      suggestedPriority: (analysis.suggestedPriority?.toLowerCase() as 'low' | 'medium' | 'high') || 'medium',
      reason: analysis.reason || 'Analyzed via Google Gemini model.',
    };
  } catch (error) {
    console.error('Sentiment analysis helper error, falling back:', error);
    return runFallbackAnalysis(title, description, messagesText);
  }
}

function runFallbackAnalysis(
  title: string,
  description: string,
  messagesText: string
): SentimentAnalysisResult {
  const allText = `${title} ${description} ${messagesText}`.toLowerCase();

  let sentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
  const negativeWords = ['error', 'broken', 'fail', 'terrible', 'bad', 'angry', 'cannot', 'refund', 'overcharged', 'issue', 'crash', 'timeout'];
  const positiveWords = ['thank', 'great', 'awesome', 'resolved', 'perfect', 'good', 'happy', 'solved', 'helpful'];

  let negCount = 0;
  let posCount = 0;
  negativeWords.forEach(w => { if (allText.includes(w)) negCount++; });
  positiveWords.forEach(w => { if (allText.includes(w)) posCount++; });

  if (negCount > posCount) {
    sentiment = 'negative';
  } else if (posCount > negCount) {
    sentiment = 'positive';
  }

  let suggestedPriority: 'low' | 'medium' | 'high' = 'medium';
  if (allText.includes('urgent') || allText.includes('blocker') || allText.includes('production') || allText.includes('down') || allText.includes('security') || allText.includes('overcharge')) {
    suggestedPriority = 'high';
  } else if (allText.includes('question') || allText.includes('how to') || allText.includes('feedback') || allText.includes('suggestion')) {
    suggestedPriority = 'low';
  }

  return {
    sentiment,
    suggestedPriority,
    reason: `Analyzed via localized rules based on keywords (Demo Mode). Found ${negCount} critical indicators.`,
  };
}
