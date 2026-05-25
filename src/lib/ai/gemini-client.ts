import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export const geminiModel = genAI.getGenerativeModel({ 
  model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  generationConfig: {
    temperature: 0.7,
    topK: 1,
    topP: 1,
    maxOutputTokens: 2048,
  },
});

export const geminiFlashModel = genAI.getGenerativeModel({ 
  model: "gemini-2.5-flash", // Faster, cheaper for simple tasks
  generationConfig: {
    temperature: 0.3,
    maxOutputTokens: 1024,
  },
});
