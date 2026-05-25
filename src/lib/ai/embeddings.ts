import { GoogleGenerativeAI } from "@google/generative-ai";
import { aiConfig } from "./config";

const genAI = new GoogleGenerativeAI(aiConfig.apiKey || "demo");

export function generateMockEmbedding(text: string): number[] {
  const embedding = new Array(768).fill(0);
  
  // Create a deterministic float array based on string characters
  for (let i = 0; i < 768; i++) {
    let hash = 0;
    const keyStr = text + i.toString();
    for (let j = 0; j < keyStr.length; j++) {
      hash = (hash << 5) - hash + keyStr.charCodeAt(j);
      hash |= 0;
    }
    embedding[i] = (hash % 1000) / 1000;
  }
  
  // Normalize vector to unit length for cosine similarity
  let sumSq = 0;
  for (const val of embedding) {
    sumSq += val * val;
  }
  const magnitude = Math.sqrt(sumSq);
  if (magnitude > 0) {
    for (let i = 0; i < 768; i++) {
      embedding[i] /= magnitude;
    }
  }
  
  return embedding;
}

export async function generateEmbedding(text: string): Promise<number[]> {
  if (!text) return new Array(768).fill(0);

  if (!aiConfig.apiKey) {
    return generateMockEmbedding(text);
  }

  try {
    const model = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const result = await model.embedContent(text);
    if (result.embedding && result.embedding.values) {
      return result.embedding.values;
    }
    throw new Error("No embedding values returned");
  } catch (error) {
    console.error("Failed to generate real embedding, using mock:", error);
    return generateMockEmbedding(text);
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
