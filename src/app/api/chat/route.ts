import { gateway } from "@ai-sdk/gateway";
import { webSearch } from "@exalabs/ai-sdk";
import type { UIMessage } from "ai";
import { streamText, convertToModelMessages, stepCountIs } from "ai";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const {
    messages,
    model = "openai/gpt-5.2",
    webSearch: enableWebSearch,
  }: {
    messages: UIMessage[];
    model?: string;
    webSearch?: boolean;
  } = await req.json();

  console.log(
    "==> Backend incoming req.json(): model:",
    model,
    "webSearch:",
    enableWebSearch,
  );

  const tools = enableWebSearch
    ? {
        webSearch: webSearch({
          type: "auto",
          numResults: 5,
        }),
      }
    : undefined;

  const result = streamText({
    model: gateway(model),
    messages: await convertToModelMessages(messages),
    system: `You are a helpful, knowledgeable, and friendly AI assistant. You can help with coding, writing, analysis, math, and general questions.

Key behaviors:
- Provide clear, well-structured responses using markdown formatting
- Use code blocks with language tags when sharing code
- Be concise but thorough
- When uncertain, acknowledge limitations honestly
- Use bullet points and headers for better readability
- If web search is available and needed, use it ONLY ONCE per turn.
- CRITICAL: If asked about real-time, current events, news, or recent information, YOU MUST use the webSearch tool. Do NOT say you cannot provide real-time updates.`,
    tools,
    stopWhen: enableWebSearch ? stepCountIs(3) : stepCountIs(1),
  });

  return result.toUIMessageStreamResponse({
    sendSources: true,
    sendReasoning: true,
  });
}
