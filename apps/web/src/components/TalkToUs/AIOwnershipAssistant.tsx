import { useEffect, useRef, useState } from "react";

import { ANALYTICS_EVENTS, trackTalkToUsEvent } from "../../analytics";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type Props = {
  apiBaseUrl: string;
};

const MAX_MESSAGE_LENGTH = 500;
const COOLDOWN_MS = 2500;

const QUICK_PROMPTS = [
  "How do I improve deployment reliability?",
  "What should a DevSecOps pipeline include?",
  "How can I take ownership of my codebase?",
  "Which Cup&Commit service fits my needs?",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I’m the Cup&Commit AI Ownership Assistant. Ask me about Technology Ownership, architecture, development, DevSecOps, deployments, testing, security, or Cup&Commit services.",
};

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function sanitizeInput(value: string): string {
  return value
    .replace(/[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]/g, "")
    .slice(0, MAX_MESSAGE_LENGTH);
}

export default function AIOwnershipAssistant({ apiBaseUrl }: Props) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, error]);

  useEffect(() => {
    if (!open) {
      return;
    }

    inputRef.current?.focus();

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open]);

  function reset() {
    setMessages([INITIAL_MESSAGE]);
    setInput("");
    setError("");
    setLoading(false);
  }

  async function sendMessage(rawMessage = input) {
    const message = sanitizeInput(rawMessage).trim();

    if (!message || loading) {
      return;
    }

    const now = Date.now();

    if (now < cooldownUntil) {
      setError("Please wait a moment before sending another message.");
      return;
    }

    setError("");
    setLoading(true);
    setCooldownUntil(now + COOLDOWN_MS);

    const history = messages
      .filter((item) => item.id !== "welcome")
      .slice(-8)
      .map(({ role, content }) => ({ role, content }));

    setMessages((current) => [
      ...current,
      { id: makeId(), role: "user", content: message },
    ]);
    setInput("");

    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/ai-assistant/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          history,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        data?: { message?: string };
        error?: { message?: string };
      };

      if (!response.ok) {
        throw new Error(
          payload.error?.message ??
            "The AI assistant is temporarily unavailable. Please try again.",
        );
      }

      const assistantMessage = payload.data?.message?.trim();

      if (!assistantMessage) {
        throw new Error("The AI assistant returned an empty response.");
      }

      trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_AI_MESSAGE_SENT);

      setMessages((current) => [
        ...current,
        {
          id: makeId(),
          role: "assistant",
          content: assistantMessage,
        },
      ]);
    } catch (requestError) {
      trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_AI_ERROR);
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function retry() {
    const lastUserMessage = [...messages]
      .reverse()
      .find((item) => item.role === "user");

    if (lastUserMessage) {
      void sendMessage(lastUserMessage.content);
    }
  }

  return (
    <>
      <section className="rounded-2xl border-2 border-blue-700 bg-white p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700">
              CUP&COMMIT
            </p>
            <h3 className="mt-1 text-lg font-bold text-black">
              AI Ownership Assistant
            </h3>
            <p className="mt-1 text-sm leading-5 text-gray-600">
              Ask practical questions about technology ownership and DevSecOps.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_AI_OPENED);
              setOpen(true);
            }}
            className="shrink-0 rounded-lg border-2 border-blue-700 bg-blue-700 px-3 py-2 text-sm font-bold text-white transition hover:bg-black focus:outline-none focus:ring-2 focus:ring-blue-700"
            aria-label="Open AI Ownership Assistant"
          >
            Ask AI
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => {
                trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_AI_OPENED);
                setOpen(true);
                window.setTimeout(() => void sendMessage(prompt), 0);
              }}
              className="rounded-lg border-2 border-blue-700 bg-blue-100 px-3 py-2 text-left text-xs font-bold text-black transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              {prompt}
            </button>
          ))}
        </div>
      </section>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-3"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-ownership-assistant-title"
            className="flex max-h-[calc(100vh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-blue-700 bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-3 border-b-2 border-blue-700 bg-blue-100 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700">
                  CUP&COMMIT
                </p>
                <h2 id="ai-ownership-assistant-title" className="mt-1 text-xl font-bold text-black">
                  Cup&Commit AI Assistant
                </h2>
                <p className="text-sm text-gray-600">
                  AI Ownership & DevSecOps Assistant
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-lg border-2 border-blue-700 bg-white px-3 py-2 text-xs font-bold text-black hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Ownership Assistant"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-blue-700 bg-white text-lg font-bold text-black hover:bg-blue-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  ×
                </button>
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-4" aria-live="polite">
              <div className="space-y-3">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={
                      message.role === "user"
                        ? "ml-auto max-w-[85%] rounded-2xl bg-blue-700 px-4 py-3 text-sm text-white"
                        : "max-w-[90%] rounded-2xl bg-blue-100 px-4 py-3 text-sm leading-6 text-black"
                    }
                  >
                    {message.content}
                  </div>
                ))}

                {loading && (
                  <div className="max-w-[90%] rounded-2xl bg-blue-100 px-4 py-3 text-sm text-black">
                    <span className="font-bold">Thinking</span>
                    <span className="ml-1 animate-pulse">...</span>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border-2 border-blue-700 bg-white p-3 text-sm text-black" role="alert">
                    <p className="font-bold">The assistant could not complete that request.</p>
                    <p className="mt-1 text-gray-600">{error}</p>
                    <button
                      type="button"
                      onClick={retry}
                      disabled={loading}
                      className="mt-2 rounded-lg border-2 border-blue-700 bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-black disabled:opacity-50"
                    >
                      Retry
                    </button>
                  </div>
                )}

                <div ref={endRef} />
              </div>
            </div>

            <form
              className="border-t-2 border-blue-100 bg-white p-3"
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage();
              }}
            >
              <label htmlFor="cupcommit-ai-input" className="text-xs font-bold uppercase tracking-wide text-blue-700">
                Talk to Us
              </label>

              <div className="mt-2 flex gap-2">
                <input
                  ref={inputRef}
                  id="cupcommit-ai-input"
                  value={input}
                  maxLength={MAX_MESSAGE_LENGTH}
                  onChange={(event) => setInput(sanitizeInput(event.target.value))}
                  placeholder="Start a conversation..."
                  disabled={loading}
                  className="min-w-0 flex-1 rounded-lg border-2 border-blue-700 px-3 py-3 text-sm text-black outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  className="rounded-lg border-2 border-blue-700 bg-blue-700 px-4 py-3 text-sm font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Send
                </button>
              </div>

              <div className="mt-1 flex justify-between gap-2 text-[11px] text-gray-500">
                <span>AI-generated guidance may be inaccurate.</span>
                <span>{input.length}/{MAX_MESSAGE_LENGTH}</span>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
