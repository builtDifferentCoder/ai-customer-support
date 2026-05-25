export interface ContextOptions {
  includeMetadata?: boolean;
  maxMessages?: number;
}

export interface MessageContext {
  sender: string;
  content: string;
  createdAt?: string | Date;
}

export interface TicketContext {
  id: string;
  title: string;
  description: string;
  customerEmail: string;
  status: string;
  priority: string;
  category: string;
  assignedTo?: { name: string | null } | null;
  messages?: MessageContext[];
}

export function buildTicketContext(ticket: TicketContext, options: ContextOptions = {}): string {
  const { includeMetadata = true, maxMessages = 15 } = options;
  let context = "";

  if (includeMetadata) {
    context += `TICKET METADATA:\n`;
    context += `- ID: ${ticket.id}\n`;
    context += `- Title: ${ticket.title}\n`;
    context += `- Description: ${ticket.description}\n`;
    context += `- Customer: ${ticket.customerEmail}\n`;
    context += `- Status: ${ticket.status}\n`;
    context += `- Priority: ${ticket.priority}\n`;
    context += `- Category: ${ticket.category}\n`;
    context += `- Assigned Agent: ${ticket.assignedTo?.name || 'Unassigned'}\n\n`;
  }

  if (ticket.messages && ticket.messages.length > 0) {
    context += `CONVERSATION HISTORY:\n`;
    const messagesToInclude = maxMessages 
      ? ticket.messages.slice(-maxMessages) 
      : ticket.messages;
      
    messagesToInclude.forEach((msg) => {
      const senderLabel = msg.sender.toUpperCase();
      const dateStr = msg.createdAt ? new Date(msg.createdAt).toLocaleString() : '';
      context += `[${dateStr}] ${senderLabel}: ${msg.content}\n`;
    });
  } else {
    context += `CONVERSATION HISTORY:\nNo messages exchanged yet.\n`;
  }

  return context;
}
