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
  ChainOfThought,
  ChainOfThoughtContent,
  ChainOfThoughtHeader,
  ChainOfThoughtStep,
  CloseChainOfThought,
} from "@/components/ai-elements/chain-of-thought";
import {
  Conversation,
  ConversationContent,
  ConversationDownload,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  InlineCitation,
  InlineCitationCard,
  InlineCitationCardBody,
  InlineCitationCardTrigger,
  InlineCitationSource,
} from "@/components/ai-elements/inline-citation";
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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

  const [isSearchExpanded, setIsSearchExpanded] = useState(true);

  const toolParts = useMemo(
    () => message.parts?.filter((p) => p.type.startsWith("tool-")) ?? [],
    [message.parts],
  );

  const webSearchParts = useMemo(
    () =>
      toolParts.filter(
        (p) => (p as { type: string }).type === "tool-webSearch",
      ) as {
        type: string;
        state: string;
        input?: { query?: string };
        output?: { results?: { url?: string; title?: string; id?: string }[] };
        errorText?: string;
      }[],
    [toolParts],
  );

  const isAllWebSearchDone = useMemo(
    () =>
      webSearchParts.length > 0 &&
      webSearchParts.every(
        (t) => t.state !== "input-streaming" && t.state !== "streaming",
      ),
    [webSearchParts],
  );

  // Auto-collapse when done, but keep expanded while running
  useEffect(() => {
    if (webSearchParts.length > 0) {
      if (isAllWebSearchDone) {
        setIsSearchExpanded(false);
      } else {
        setIsSearchExpanded(true);
      }
    }
  }, [isAllWebSearchDone, webSearchParts.length]);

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
        {(() => {
          const otherToolParts = (toolParts as {
            type: string;
            state: string;
            input: unknown;
            output: unknown;
            errorText?: string;
          }[]).filter((p) => p.type !== "tool-webSearch");

          const totalResultsCount = webSearchParts.reduce(
            (acc, t) => acc + (t.output?.results?.length ?? 0),
            0,
          );

          const webSearchContent =
            webSearchParts.length > 0 ? (
              <ChainOfThought
                key="merged-web-search"
                open={isSearchExpanded}
                onOpenChange={setIsSearchExpanded}
              >
                <ChainOfThoughtHeader>
                  <span>
                    {!isAllWebSearchDone
                      ? "Searching"
                      : `Reviewed ${totalResultsCount} sources`}
                  </span>
                </ChainOfThoughtHeader>
                <ChainOfThoughtContent>
                  <ChainOfThoughtStep
                    label={
                      <div className="flex flex-wrap gap-2">
                        <span>Searching for</span>
                        {webSearchParts.map((t, idx) => (
                          <span
                            key={`query-text-${t.input?.query ?? idx}`}
                            className="font-medium italic text-foreground"
                          >
                            "{t.input?.query ?? "..."}"
                          </span>
                        ))}
                      </div>
                    }
                    status="complete"
                  />

                  {webSearchParts.some((t) => t.output?.results) && (
                    <ChainOfThoughtStep
                      label="Found Results"
                      status="complete"
                      description={`${totalResultsCount} pages found`}
                    >
                      <div className="mt-2 w-full border block p-2 rounded-lg bg-secondary/5 max-h-[240px] overflow-y-auto overflow-x-hidden space-y-1.5 scrollbar-thin scrollbar-thumb-primary/20 hover:scrollbar-thumb-primary/30">
                        {webSearchParts.flatMap((t, partIdx) => {
                          const results = t.output?.results;
                          if (!Array.isArray(results)) return [];
                          return results.map((result, i) => {
                            const href = result.url ?? "#";
                            const keyId = `result-${partIdx}-${result.id ?? result.url ?? i}`;
                            let displayTitle = result.title || "Source";
                            if (displayTitle === "Source" && result.url) {
                              try {
                                displayTitle = new URL(result.url).hostname;
                              } catch {
                                // Ignore URL parsing errors
                              }
                            }

                            return (
                              <div
                                key={keyId}
                                className="flex max-w-full items-center gap-1.5 text-xs text-muted-foreground"
                              >
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hover:underline block truncate text-foreground"
                                >
                                  {displayTitle}
                                </a>
                              </div>
                            );
                          });
                        })}
                      </div>
                    </ChainOfThoughtStep>
                  )}
                  {isAllWebSearchDone && <CloseChainOfThought />}
                </ChainOfThoughtContent>
              </ChainOfThought>
            ) : null;

          return (
            <>
              {webSearchContent}
              {otherToolParts.map((t, idx) => (
                <Tool key={`${t.type}-${idx}`} defaultOpen={isLast}>
                  <ToolHeader
                    type={t.type as "tool-"}
                    state={t.state as "input-streaming"}
                  />
                  <ToolContent>
                    <ToolInput input={t.input} />
                    <ToolOutput output={t.output} errorText={t.errorText} />
                  </ToolContent>
                </Tool>
              ))}
            </>
          );
        })()}

        {/* Message Content */}
        <MessageContent>
          {message.parts?.map((part, index) => {
            if (part.type === "text" && part.text) {
              const messageComponents = {
                a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
                  const { href, children, ...rest } = props;
                  const textStr = Array.isArray(children)
                    ? children.join("")
                    : String(children ?? "");
                  const isCitation = /^\[?\d+\]?$/.test(textStr.trim());

                  if (isCitation && href) {
                    interface SearchResult {
                      url: string;
                      title?: string;
                      text?: string;
                      favicon?: string;
                    }

                    // Try to find the source details in tool outputs for a richer hover card
                    const searchResults = (message.parts ?? []).flatMap((p) => {
                      if (p.type.startsWith("tool-") && "toolName" in p) {
                        const toolPart = p as {
                          toolName: string;
                          output?: { results?: SearchResult[] };
                        };
                        if (
                          toolPart.toolName === "webSearch" &&
                          toolPart.output
                        ) {
                          return toolPart.output.results ?? [];
                        }
                      }
                      return [];
                    });

                    const source = searchResults.find((r) => r.url === href);
                    let hostname = href;
                    try {
                      hostname = new URL(href).hostname;
                    } catch {
                      // fallback to original href
                    }

                    const favicon =
                      source?.favicon ||
                      `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`;

                    return (
                      <InlineCitation>
                        <InlineCitationCard>
                          <InlineCitationCardTrigger sources={[href]}>
                            {children}
                          </InlineCitationCardTrigger>
                          <InlineCitationCardBody>
                            <InlineCitationSource
                              url={href}
                              title={source?.title || hostname}
                              description={source?.text}
                              image={favicon}
                            />
                          </InlineCitationCardBody>
                        </InlineCitationCard>
                      </InlineCitation>
                    );
                  }

                  return (
                    <a
                      href={href}
                      className="text-primary hover:underline"
                      target="_blank"
                      rel="noreferrer"
                      {...rest}
                    >
                      {children}
                    </a>
                  );
                },
              };

              return (
                <MessageResponse
                  key={`${message.id}-text-${index}`}
                  components={messageComponents}
                >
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

  const activeState = useRef({ model, useWebSearch });
  useEffect(() => {
    activeState.current = { model, useWebSearch };
  }, [model, useWebSearch]);

  const transport = useMemo(() => {
    return new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages, id }) => {
        return {
          body: {
            messages,
            id,
            model: activeState.current.model,
            webSearch: activeState.current.useWebSearch,
          },
        };
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { messages, status, sendMessage, regenerate, setMessages } = useChat({
    transport,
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
