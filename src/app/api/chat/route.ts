import { SYSETM_PROMPT } from "@/lib/system";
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
    system: SYSETM_PROMPT,
    tools,
    stopWhen: enableWebSearch ? stepCountIs(3) : stepCountIs(1),
  });

  return result.toUIMessageStreamResponse({
    sendSources: true,
    sendReasoning: true,
  });
}
