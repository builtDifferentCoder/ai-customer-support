import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { geminiFlashModel } from '@/lib/ai/gemini-client';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { ticketId } = await request.json();

    if (!ticketId) {
      return NextResponse.json({ error: 'Ticket ID is required' }, { status: 400 });
    }

    // Check system settings
    const settings = await prisma.systemSettings.findUnique({
      where: { id: 'default' },
    });
    
    const aiEnabled = settings ? settings.aiEnabled : true;
    const aiMockMode = settings ? settings.aiMockMode : false;

    if (!aiEnabled) {
      return NextResponse.json(
        { error: 'AI features are disabled in System Settings.' },
        { status: 400 }
      );
    }

    // Load ticket and messages
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        messages: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (aiMockMode || !apiKey) {
      const draft = generateMockArticleDraft(ticket);
      return NextResponse.json(draft);
    }

    try {
      const model = geminiFlashModel;

      const messagesText = ticket.messages
        .map((m) => `${m.sender.toUpperCase()}: ${m.content}`)
        .join('\n');

      const prompt = `You are Pinky, the Knowledge Authoring Assistant. Analyze the customer support ticket and its resolution below, then generate a comprehensive Knowledge Base Article in markdown format.

Ticket Details:
- Title: ${ticket.title}
- Description: ${ticket.description}
- Category: ${ticket.category}
- Priority: ${ticket.priority}

Conversation History:
${messagesText || 'No messages yet.'}

Instructions:
- Write a professional article title.
- Choose the best matching category from: 'Getting Started', 'Troubleshooting & Errors', 'API & Developer Tools', 'Billing & Subscriptions'.
- Generate detailed step-by-step instructions (in markdown) explaining how to resolve the issue described in the ticket, based on the conversation log.
- Output ONLY a JSON object containing the fields: "title" (string), "category" (string), and "content" (string, containing the markdown content of the article). Do not wrap in markdown code blocks like \`\`\`json. Output raw JSON only.`;

      const result = await model.generateContent(prompt);
      let text = result.response.text().trim();
      
      // Clean up potential markdown code block wrapping
      if (text.startsWith('```json')) {
        text = text.substring(7);
      }
      if (text.endsWith('```')) {
        text = text.substring(0, text.length - 3);
      }
      text = text.trim();

      try {
        const articleJSON = JSON.parse(text);
        return NextResponse.json({
          title: articleJSON.title || `How to Resolve: ${ticket.title}`,
          category: articleJSON.category || 'Getting Started',
          content: articleJSON.content || `### Resolution Guide\n\n${ticket.description}`,
        });
      } catch (parseError) {
        console.error('Failed to parse Gemini article JSON, falling back:', text, parseError);
        const draft = generateMockArticleDraft(ticket);
        return NextResponse.json(draft);
      }
    } catch (apiError) {
      console.error('Gemini article generator error, falling back:', apiError);
      const draft = generateMockArticleDraft(ticket);
      return NextResponse.json(draft);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function generateMockArticleDraft(ticket: { title: string; category: string; description: string }) {
  const title = `Troubleshooting Guide: ${ticket.title}`;
  
  let category = 'Getting Started';
  const cat = ticket.category.toLowerCase();
  if (cat.includes('billing')) {
    category = 'Billing & Subscriptions';
  } else if (cat.includes('bug') || cat.includes('report')) {
    category = 'Troubleshooting & Errors';
  } else if (cat.includes('api') || cat.includes('technical')) {
    category = 'API & Developer Tools';
  }

  const content = `### Issue Overview
We recently resolved an issue regarding: **${ticket.title}**.
${ticket.description}

### Resolution Steps
Based on the ticket conversation and customer logs, follow these steps to resolve this problem:

1. **Verify user settings**: Check the account profile and authentication variables.
2. **Clear cached configurations**: Clean application cookies or restart local server instances to reload correct configuration files.
3. **Validate webhook/billing status**: Check that Stripe or payment gateways have cleared pending triggers.
4. **Test the changes**: Have the customer perform the request again to verify the issue is resolved.

*Note: For more support on this topic, please contact PinkSupport support team.*`;

  return { title, category, content };
}
