import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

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

    // Load ticket
    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    // Fetch all articles
    const articles = await prisma.article.findMany();

    // Extract keywords from ticket title and description
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'to', 'for', 'with', 'in', 'on', 'at', 'by',
      'from', 'about', 'how', 'why', 'what', 'gets', 'getting', 'issue', 'problem', 'error', 'bug', 'ticket', 'support'
    ]);

    const cleanText = `${ticket.title} ${ticket.category}`
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s]/g, ' ');
      
    const keywords = cleanText
      .split(/\s+/)
      .filter((word) => word.length > 2 && !stopWords.has(word));

    if (keywords.length === 0) {
      // Return top 3 articles by views if no keywords match
      const fallbackArticles = articles
        .sort((a, b) => b.views - a.views)
        .slice(0, 3);
      return NextResponse.json(fallbackArticles);
    }

    // Score each article
    const scoredArticles = articles.map((article) => {
      let score = 0;
      const titleLower = article.title.toLowerCase();
      const contentLower = article.content.toLowerCase();
      const categoryLower = article.category.toLowerCase();

      keywords.forEach((keyword) => {
        // Higher weight for title and category matches
        if (titleLower.includes(keyword)) score += 5;
        if (categoryLower.includes(keyword)) score += 3;
        if (contentLower.includes(keyword)) score += 1;
      });

      return { article, score };
    });

    // Sort by score and take top 3
    const relatedArticles = scoredArticles
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.article);

    // If less than 3 articles match, fill with popular articles
    if (relatedArticles.length < 3) {
      const existingIds = new Set(relatedArticles.map((a) => a.id));
      const fillerArticles = articles
        .filter((a) => !existingIds.has(a.id))
        .sort((a, b) => b.views - a.views);

      while (relatedArticles.length < 3 && fillerArticles.length > 0) {
        relatedArticles.push(fillerArticles.shift()!);
      }
    }

    return NextResponse.json(relatedArticles);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
