import { geminiFlashModel } from './gemini-client';
import { aiConfig } from './config';

export async function translateText(text: string, targetLanguage: string): Promise<string> {
  if (!text || !targetLanguage) return text;
  
  if (!aiConfig.apiKey) {
    return `[Translated to ${targetLanguage}]: ${text}`;
  }

  try {
    const prompt = `You are a professional customer support translator. Translate the following text into ${targetLanguage}.
Maintain the original tone, spacing, punctuation, and format. Do not add any introductory or concluding comments. Output ONLY the translated text and nothing else.

Text to translate:
"""
${text}
"""`;

    const result = await geminiFlashModel.generateContent(prompt);
    const translated = result.response.text().trim();
    
    // In case the model adds quotes around the response, strip them
    if (translated.startsWith('"') && translated.endsWith('"')) {
      return translated.substring(1, translated.length - 1);
    }
    return translated;
  } catch (error) {
    console.error('Translation error, falling back:', error);
    return `[Translated to ${targetLanguage}]: ${text}`;
  }
}
