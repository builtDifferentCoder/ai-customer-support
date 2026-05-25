export const prompts = {
  suggestResponse: (title: string, description: string, category: string, priority: string, messagesText: string) => `
You are Pinky, an expert AI customer support assistant for PinkSupport. Generate a helpful, professional, and friendly response draft to send to the customer.

Ticket Details:
- Title: ${title}
- Description: ${description}
- Category: ${category}
- Priority: ${priority}

Conversation History:
${messagesText || 'No messages yet.'}

Instructions:
- Keep the draft response concise, clear, and action-oriented.
- Do not add placeholders like [Your Name] or [Date] at the end; just write the message.
- Output ONLY the body of the response message.`,

  categorize: (title: string, description: string) => `
Classify this customer support ticket into exactly one of the following categories:
- Technical
- Billing
- Feature Request
- Bug Report

Ticket Title: "${title}"
Ticket Description: "${description}"

Respond with ONLY the category name from the list above and nothing else. No markdown, no punctuation.`,

  sentimentAndPriority: (title: string, description: string, messagesText: string) => `
Analyze this customer support ticket and return a JSON object with:
1. "sentiment": one of "positive", "neutral", "negative"
2. "suggestedPriority": one of "low", "medium", "high"
3. "reason": a short explanation (1-2 sentences) of why this sentiment and priority was chosen

Ticket Details:
- Title: ${title}
- Description: ${description}

Conversation History:
${messagesText || 'No messages yet.'}

Respond with valid JSON ONLY. No markdown block wrappers, no preamble.`
};
