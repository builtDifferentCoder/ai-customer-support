export const SENTIMENT_PROMPT = `
Analyze this customer support ticket and the message history to determine the overall customer sentiment (positive, neutral, or negative) and recommend a priority level (low, medium, or high) with a concise, 1-sentence reason.

Ticket subject: {subject}
Ticket description: {description}
Messages:
{messages}

You must return your response in raw JSON format matching this structure, with no markdown code blocks and no preamble:
{
  "sentiment": "positive" | "neutral" | "negative",
  "suggestedPriority": "low" | "medium" | "high",
  "reason": "1-sentence explanation for the sentiment and priority suggestion"
}
`;
