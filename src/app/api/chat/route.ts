import { streamText, convertToModelMessages } from "ai";
import type { UIMessage } from "ai";
import { gateway } from "@ai-sdk/gateway";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const {
    messages,
    model = "openai/gpt-4o-mini",
  }: {
    messages: UIMessage[];
    model?: string;
  } = await req.json();

  const result = streamText({
    model: gateway(model),
    messages: await convertToModelMessages(messages),
    system: `You are a helpful, knowledgeable, and friendly AI assistant. You can help with coding, writing, analysis, math, and general questions.

Key behaviors:
- Provide clear, well-structured responses using markdown formatting
- Use code blocks with language tags when sharing code
- Be concise but thorough
- When uncertain, acknowledge limitations honestly
- Use bullet points and headers for better readability`,
  });

  return result.toUIMessageStreamResponse({
    sendSources: true,
    sendReasoning: true,
  });
}
