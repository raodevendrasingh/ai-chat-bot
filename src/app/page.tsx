"use client";

import type { UIMessage } from "ai";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";

import {
  Attachment,
  AttachmentPreview,
  AttachmentRemove,
  Attachments,
  type AttachmentData,
} from "@/components/ai-elements/attachments";
import {
  Conversation,
  ConversationContent,
  ConversationDownload,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  ModelSelector,
  ModelSelectorContent,
  ModelSelectorEmpty,
  ModelSelectorGroup,
  ModelSelectorInput,
  ModelSelectorItem,
  ModelSelectorList,
  ModelSelectorLogo,
  ModelSelectorLogoGroup,
  ModelSelectorName,
  ModelSelectorTrigger,
} from "@/components/ai-elements/model-selector";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import {
  Source,
  Sources,
  SourcesContent,
  SourcesTrigger,
} from "@/components/ai-elements/sources";
import { SpeechInput } from "@/components/ai-elements/speech-input";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  BotIcon,
  CheckIcon,
  ClipboardIcon,
  GlobeIcon,
  MessageSquarePlusIcon,
  MoonIcon,
  RefreshCwIcon,
  SparklesIcon,
  SunIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  Trash2Icon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

// ─── Model Definitions ───────────────────────────────────────────────────────

const models = [
  {
    chef: "OpenAI",
    chefSlug: "openai",
    id: "openai/gpt-4o",
    name: "GPT-4o",
    providers: ["openai"],
  },
  {
    chef: "OpenAI",
    chefSlug: "openai",
    id: "openai/gpt-4o-mini",
    name: "GPT-4o Mini",
    providers: ["openai"],
  },
  {
    chef: "OpenAI",
    chefSlug: "openai",
    id: "openai/o3-mini",
    name: "o3-mini",
    providers: ["openai"],
  },
  {
    chef: "Anthropic",
    chefSlug: "anthropic",
    id: "anthropic/claude-sonnet-4",
    name: "Claude Sonnet 4",
    providers: ["anthropic"],
  },
  {
    chef: "Anthropic",
    chefSlug: "anthropic",
    id: "anthropic/claude-3.5-haiku",
    name: "Claude 3.5 Haiku",
    providers: ["anthropic"],
  },
  {
    chef: "Google",
    chefSlug: "google",
    id: "google/gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    providers: ["google"],
  },
];

const chefs = ["OpenAI", "Anthropic", "Google"];

const suggestions = [
  "Explain quantum computing in simple terms",
  "Write a Python function for binary search",
  "What are the best practices for React?",
  "Help me write a cover letter",
  "Compare REST vs GraphQL APIs",
  "Explain the SOLID principles",
];

// ─── Sub-Components ──────────────────────────────────────────────────────────

const AttachmentItem = ({
  attachment,
  onRemove,
}: {
  attachment: AttachmentData;
  onRemove: (id: string) => void;
}) => {
  const handleRemove = useCallback(() => {
    onRemove(attachment.id);
  }, [onRemove, attachment.id]);

  return (
    <Attachment data={attachment} onRemove={handleRemove}>
      <AttachmentPreview />
      <AttachmentRemove />
    </Attachment>
  );
};

const PromptInputAttachmentsDisplay = () => {
  const attachments = usePromptInputAttachments();
  const handleRemove = useCallback(
    (id: string) => {
      attachments.remove(id);
    },
    [attachments],
  );

  if (attachments.files.length === 0) return null;

  return (
    <Attachments variant="inline">
      {attachments.files.map((attachment) => (
        <AttachmentItem
          attachment={attachment}
          key={attachment.id}
          onRemove={handleRemove}
        />
      ))}
    </Attachments>
  );
};

const SuggestionItem = ({
  suggestion,
  onClick,
}: {
  suggestion: string;
  onClick: (suggestion: string) => void;
}) => {
  const handleClick = useCallback(() => {
    onClick(suggestion);
  }, [onClick, suggestion]);

  return <Suggestion onClick={handleClick} suggestion={suggestion} />;
};

const ModelItem = ({
  m,
  isSelected,
  onSelect,
}: {
  m: (typeof models)[0];
  isSelected: boolean;
  onSelect: (id: string) => void;
}) => {
  const handleSelect = useCallback(() => {
    onSelect(m.id);
  }, [onSelect, m.id]);

  return (
    <ModelSelectorItem onSelect={handleSelect} value={m.id}>
      <ModelSelectorLogo provider={m.chefSlug} />
      <ModelSelectorName>{m.name}</ModelSelectorName>
      <ModelSelectorLogoGroup>
        {m.providers.map((provider) => (
          <ModelSelectorLogo key={provider} provider={provider} />
        ))}
      </ModelSelectorLogoGroup>
      {isSelected ? (
        <CheckIcon className="ml-auto size-4" />
      ) : (
        <div className="ml-auto size-4" />
      )}
    </ModelSelectorItem>
  );
};

// ─── Message Rendering ──────────────────────────────────────────────────────

const ChatMessage = ({
  message,
  isLast,
  onRegenerate,
}: {
  message: UIMessage;
  isLast: boolean;
  onRegenerate?: () => void;
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = useCallback(
    (text: string) => {
      navigator.clipboard.writeText(text);
      setCopiedId(message.id);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopiedId(null), 2000);
    },
    [message.id],
  );

  const textContent = useMemo(
    () =>
      message.parts
        ?.filter((p) => p.type === "text")
        .map((p) => (p as { type: "text"; text: string }).text)
        .join("\n") ?? "",
    [message.parts],
  );

  const reasoningParts = useMemo(
    () => message.parts?.filter((p) => p.type === "reasoning") ?? [],
    [message.parts],
  );

  const sourceParts = useMemo(
    () => message.parts?.filter((p) => p.type === "source-url") ?? [],
    [message.parts],
  );

  const toolParts = useMemo(
    () => message.parts?.filter((p) => p.type.startsWith("tool-")) ?? [],
    [message.parts],
  );

  return (
    <Message from={message.role}>
      <div className="space-y-2">
        {/* Sources */}
        {sourceParts.length > 0 && (
          <Sources>
            <SourcesTrigger count={sourceParts.length} />
            <SourcesContent>
              {sourceParts.map((source) => {
                const s = source as {
                  type: "source-url";
                  sourceId: string;
                  url: string;
                  title?: string;
                };
                return (
                  <Source
                    href={s.url ?? "#"}
                    key={s.sourceId}
                    title={s.title ?? "Source"}
                  />
                );
              })}
            </SourcesContent>
          </Sources>
        )}

        {/* Reasoning */}
        {reasoningParts.map((part) => {
          const r = part as {
            type: "reasoning";
            text: string;
            state?: "streaming" | "done";
          };
          return (
            <Reasoning key={r.text?.slice(0, 20) ?? "reasoning"}>
              <ReasoningTrigger />
              <ReasoningContent>{r.text}</ReasoningContent>
            </Reasoning>
          );
        })}

        {/* Tool Invocations */}
        {toolParts.map((part) => {
          const t = part as {
            type: string;
            state: string;
            input: unknown;
            output: unknown;
            errorText?: string;
          };
          return (
            <Tool key={t.type} defaultOpen={isLast}>
              <ToolHeader
                type={t.type as "tool-"}
                state={t.state as "input-streaming"}
              />
              <ToolContent>
                <ToolInput input={t.input} />
                <ToolOutput output={t.output} errorText={t.errorText} />
              </ToolContent>
            </Tool>
          );
        })}

        {/* Message Content */}
        <MessageContent>
          {message.parts?.map((part) => {
            if (part.type === "text" && part.text) {
              return (
                <MessageResponse key={part.text.slice(0, 30)}>
                  {part.text}
                </MessageResponse>
              );
            }
            return null;
          })}
        </MessageContent>

        {/* Message Actions for assistant messages */}
        {message.role === "assistant" && textContent && (
          <MessageActions>
            <MessageAction
              tooltip="Copy"
              onClick={() => handleCopy(textContent)}
            >
              {copiedId === message.id ? (
                <CheckIcon className="size-3.5" />
              ) : (
                <ClipboardIcon className="size-3.5" />
              )}
            </MessageAction>
            <MessageAction tooltip="Good response">
              <ThumbsUpIcon className="size-3.5" />
            </MessageAction>
            <MessageAction tooltip="Bad response">
              <ThumbsDownIcon className="size-3.5" />
            </MessageAction>
            {isLast && onRegenerate && (
              <MessageAction tooltip="Regenerate" onClick={onRegenerate}>
                <RefreshCwIcon className="size-3.5" />
              </MessageAction>
            )}
          </MessageActions>
        )}
      </div>
    </Message>
  );
};

// ─── Main Chat Component ─────────────────────────────────────────────────────

export default function ChatPage() {
  const [model, setModel] = useState<string>(models[0].id);
  const [modelSelectorOpen, setModelSelectorOpen] = useState(false);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [input, setInput] = useState("");

  // Initialize dark mode from system preference
  useEffect(() => {
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    setDarkMode(prefersDark);
    if (prefersDark) {
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }, []);

  const { messages, status, sendMessage, regenerate, setMessages } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: {
        model,
        webSearch: useWebSearch,
      },
    }),
    onError: (error) => {
      toast.error("Failed to send message", {
        description: error.message,
      });
    },
  });

  const selectedModelData = useMemo(
    () => models.find((m) => m.id === model),
    [model],
  );

  const conversationMessages = useMemo(
    () =>
      messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content:
          m.parts
            ?.filter((p) => p.type === "text")
            .map((p) => (p as { type: "text"; text: string }).text)
            .join("\n") ?? "",
      })),
    [messages],
  );

  const handleSubmit = useCallback(
    (message: PromptInputMessage) => {
      if (!message.text?.trim() && !message.files?.length) return;

      if (message.files?.length) {
        toast.success("Files attached", {
          description: `${message.files.length} file(s) attached to message`,
        });
      }

      sendMessage({
        text: message.text || "",
        files: message.files,
      });
      setInput("");
    },
    [sendMessage],
  );

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      sendMessage({ text: suggestion });
    },
    [sendMessage],
  );

  const handleTranscriptionChange = useCallback((transcript: string) => {
    setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  }, []);

  const handleTextChange = useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInput(event.target.value);
    },
    [],
  );

  const toggleWebSearch = useCallback(() => {
    setUseWebSearch((prev) => !prev);
  }, []);

  const handleModelSelect = useCallback((modelId: string) => {
    setModel(modelId);
    setModelSelectorOpen(false);
  }, []);

  const handleNewChat = useCallback(() => {
    setMessages([]);
    setInput("");
    toast.success("New conversation started");
  }, [setMessages]);

  const handleRegenerate = useCallback(() => {
    regenerate();
  }, [regenerate]);

  const chatStatus = useMemo(():
    | "submitted"
    | "streaming"
    | "ready"
    | "error" => {
    if (status === "submitted") return "submitted";
    if (status === "streaming") return "streaming";
    if (status === "error") return "error";
    return "ready";
  }, [status]);

  const isSubmitDisabled = useMemo(
    () =>
      !input.trim() || chatStatus === "streaming" || chatStatus === "submitted",
    [input, chatStatus],
  );

  return (
    <div className="flex h-dvh flex-col bg-background">
      {/* ─── Header ──────────────────────────────────────────────────── */}
      <header className="flex shrink-0 items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <SparklesIcon className="size-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold">AI Chat</h1>
            <p className="text-xs text-muted-foreground">
              Powered by AI SDK &amp; AI Elements
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            title="New Chat"
          >
            <MessageSquarePlusIcon className="size-4" />
            <span className="hidden sm:inline">New Chat</span>
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              title="Clear Chat"
            >
              <Trash2Icon className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleDarkMode}
            className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            title="Toggle dark mode"
          >
            {darkMode ? (
              <SunIcon className="size-4" />
            ) : (
              <MoonIcon className="size-4" />
            )}
          </button>
        </div>
      </header>

      {/* ─── Chat Area ───────────────────────────────────────────────── */}
      <div className="relative flex flex-1 flex-col overflow-hidden">
        <Conversation>
          <ConversationContent className="mx-auto w-full max-w-3xl">
            {messages.length === 0 ? (
              <ConversationEmptyState
                title="Welcome to AI Chat"
                description="Ask me anything — I can help with coding, writing, analysis, and more."
                icon={<BotIcon className="size-10 text-primary/60" />}
              />
            ) : (
              messages.map((message, index) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  isLast={index === messages.length - 1}
                  onRegenerate={
                    message.role === "assistant" ? handleRegenerate : undefined
                  }
                />
              ))
            )}

            {/* Streaming indicator */}
            {(chatStatus === "submitted" || chatStatus === "streaming") &&
              messages[messages.length - 1]?.role === "user" && (
                <Message from="assistant">
                  <MessageContent>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <div className="flex gap-1">
                        <span className="size-2 animate-bounce rounded-full bg-primary/40 [animation-delay:-0.3s]" />
                        <span className="size-2 animate-bounce rounded-full bg-primary/40 [animation-delay:-0.15s]" />
                        <span className="size-2 animate-bounce rounded-full bg-primary/40" />
                      </div>
                      <span className="text-xs">Thinking...</span>
                    </div>
                  </MessageContent>
                </Message>
              )}
          </ConversationContent>
          <ConversationScrollButton />
          {messages.length > 0 && (
            <ConversationDownload
              messages={conversationMessages}
              filename="ai-chat-conversation.md"
            />
          )}
        </Conversation>

        {/* ─── Input Area ──────────────────────────────────────────── */}
        <div className="shrink-0 border-t bg-background/80 backdrop-blur-sm">
          <div className="mx-auto w-full max-w-3xl space-y-3 px-4 pb-4 pt-3">
            {/* Suggestions - shown only when no messages */}
            {messages.length === 0 && (
              <Suggestions>
                {suggestions.map((suggestion) => (
                  <SuggestionItem
                    key={suggestion}
                    onClick={handleSuggestionClick}
                    suggestion={suggestion}
                  />
                ))}
              </Suggestions>
            )}

            {/* Prompt Input */}
            <PromptInput globalDrop multiple onSubmit={handleSubmit}>
              <PromptInputHeader>
                <PromptInputAttachmentsDisplay />
              </PromptInputHeader>
              <PromptInputBody>
                <PromptInputTextarea
                  onChange={handleTextChange}
                  value={input}
                  placeholder="Send a message..."
                />
              </PromptInputBody>
              <PromptInputFooter>
                <PromptInputTools>
                  {/* Action Menu with Attachments */}
                  <PromptInputActionMenu>
                    <PromptInputActionMenuTrigger />
                    <PromptInputActionMenuContent>
                      <PromptInputActionAddAttachments />
                    </PromptInputActionMenuContent>
                  </PromptInputActionMenu>

                  {/* Speech Input */}
                  <SpeechInput
                    className="shrink-0"
                    onTranscriptionChange={handleTranscriptionChange}
                    size="icon-sm"
                    variant="ghost"
                  />

                  {/* Web Search Toggle */}
                  <PromptInputButton
                    onClick={toggleWebSearch}
                    variant={useWebSearch ? "default" : "ghost"}
                  >
                    <GlobeIcon size={16} />
                    <span className="hidden sm:inline">Search</span>
                  </PromptInputButton>

                  {/* Model Selector */}
                  <ModelSelector
                    onOpenChange={setModelSelectorOpen}
                    open={modelSelectorOpen}
                  >
                    <ModelSelectorTrigger asChild>
                      <PromptInputButton>
                        {selectedModelData?.chefSlug && (
                          <ModelSelectorLogo
                            provider={selectedModelData.chefSlug}
                          />
                        )}
                        {selectedModelData?.name && (
                          <ModelSelectorName className="hidden sm:inline">
                            {selectedModelData.name}
                          </ModelSelectorName>
                        )}
                      </PromptInputButton>
                    </ModelSelectorTrigger>
                    <ModelSelectorContent>
                      <ModelSelectorInput placeholder="Search models..." />
                      <ModelSelectorList>
                        <ModelSelectorEmpty>
                          No models found.
                        </ModelSelectorEmpty>
                        {chefs.map((chef) => (
                          <ModelSelectorGroup heading={chef} key={chef}>
                            {models
                              .filter((m) => m.chef === chef)
                              .map((m) => (
                                <ModelItem
                                  isSelected={model === m.id}
                                  key={m.id}
                                  m={m}
                                  onSelect={handleModelSelect}
                                />
                              ))}
                          </ModelSelectorGroup>
                        ))}
                      </ModelSelectorList>
                    </ModelSelectorContent>
                  </ModelSelector>
                </PromptInputTools>

                <PromptInputSubmit
                  disabled={isSubmitDisabled}
                  status={chatStatus}
                />
              </PromptInputFooter>
            </PromptInput>

            {/* Footer */}
            <p className="text-center text-[11px] text-muted-foreground/60">
              AI can make mistakes. Verify important information.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
