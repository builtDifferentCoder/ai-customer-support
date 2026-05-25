import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { generateEmbedding, cosineSimilarity } from '@/lib/ai/embeddings';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    if (!id) {
      return NextResponse.json({ error: 'Ticket ID is required' }, { status: 400 });
    }

    // 1. Fetch current ticket
    const targetTicket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!targetTicket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    // 2. Generate/fetch current ticket embedding
    let targetEmbedding: number[];
    if (targetTicket.embedding) {
      targetEmbedding = JSON.parse(targetTicket.embedding);
    } else {
      const textToEmbed = `${targetTicket.title} ${targetTicket.description}`;
      targetEmbedding = await generateEmbedding(textToEmbed);
      // Save it back to cache
      await prisma.ticket.update({
        where: { id },
        data: { embedding: JSON.stringify(targetEmbedding) },
      });
    }

    // 3. Fetch all other tickets
    const otherTickets = await prisma.ticket.findMany({
      where: {
        id: { not: id },
      },
    });

    interface SimilarTicketResult {
      id: string;
      title: string;
      status: string;
      priority: string;
      category: string;
      createdAt: Date;
      similarity: number;
    }

    const similarities: SimilarTicketResult[] = [];

    // 4. Calculate similarities and populate embeddings lazily
    for (const other of otherTickets) {
      let otherEmbedding: number[];
      if (other.embedding) {
        otherEmbedding = JSON.parse(other.embedding);
      } else {
        const textToEmbed = `${other.title} ${other.description}`;
        otherEmbedding = await generateEmbedding(textToEmbed);
        // Cache embedding in the database
        await prisma.ticket.update({
          where: { id: other.id },
          data: { embedding: JSON.stringify(otherEmbedding) },
        });
      }

      const score = cosineSimilarity(targetEmbedding, otherEmbedding);
      similarities.push({
        id: other.id,
        title: other.title,
        status: other.status,
        priority: other.priority,
        category: other.category,
        createdAt: other.createdAt,
        similarity: Math.round(score * 100),
      });
    }

    // 5. Sort by similarity score descending and return top 3
    similarities.sort((a, b) => b.similarity - a.similarity);
    const topSimilar = similarities.slice(0, 3);

    return NextResponse.json(topSimilar);
  } catch (error) {
    console.error('Similar tickets search error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
