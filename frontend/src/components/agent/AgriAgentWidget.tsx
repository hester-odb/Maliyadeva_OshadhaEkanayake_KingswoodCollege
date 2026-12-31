import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bot,
  Cpu,
  Send,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { agentApi } from "../../api";
import {
  AgentAction,
  AgentChatTurn,
  AgentToolCall,
} from "../../types/domain";
import { AppPage } from "../layout/Navbar";
import { Badge } from "../ui/Badge";

interface UiMessage extends AgentChatTurn {
  id: number;
  engine?: string;
  tool_calls?: AgentToolCall[];
  actions?: AgentAction[];
  suggestions?: string[];
}

interface AgriAgentWidgetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (page: AppPage) => void;
}

const DEFAULT_PROMPTS = [
  "Compare Tomato wholesale prices across DECs",
  "Simulate 1000kg Carrot for 5 days with cold storage",
  "Find cold storage hubs near Matale",
  "Show Grade A harvest listings",
];

function renderFormattedText(text: string): React.ReactNode {
  return text.split("\n").map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const rendered = parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-bold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
    return (
      <p key={lineIdx} className={line.startsWith("- ") ? "pl-2" : lineIdx > 0 ? "mt-1.5" : ""}>
        {rendered}
      </p>
    );
  });
}

export const AgriAgentWidget: React.FC<AgriAgentWidgetProps> = ({
  open,
  onOpenChange,
  onNavigate,
}) => {
  const [messages, setMessages] = useState<UiMessage[]>([
    {
      id: 1,
      role: "assistant",
      content:
        "Ayubowan! I am **GoviMind AI**, your GoviLink agricultural agent. I query live local DEC prices, simulate spoilage & profit, locate cold-storage capacity, and search farm batches.",
      suggestions: DEFAULT_PROMPTS.slice(0, 3),
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [engineLabel, setEngineLabel] = useState<string>("local-agent");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    agentApi
      .getCapabilities()
      .then((caps) => setEngineLabel(caps.engine))
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: UiMessage = {
      id: Date.now(),
      role: "user",
      content: trimmed,
    };
    const history: AgentChatTurn[] = messages
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await agentApi.chat(trimmed, history);
      setEngineLabel(res.engine);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: res.reply,
          engine: res.engine,
          tool_calls: res.tool_calls,
          actions: res.actions,
          suggestions: res.suggestions,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content:
            err instanceof Error
              ? `I encountered an issue running that query: ${err.message}`
              : "Unable to process request right now.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const resetChat = () => {
    setMessages([
      {
        id: Date.now(),
        role: "assistant",
        content:
          "Conversation reset. Ask **GoviMind AI** about DEC wholesale prices, spoilage simulation, cold storage, or harvest listings.",
        suggestions: DEFAULT_PROMPTS.slice(0, 3),
      },
    ]);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open GoviMind AI Agent"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2.5 rounded-full bg-paddy-700 px-5 py-3.5 text-sm font-bold text-white shadow-xl ring-2 ring-white transition hover:scale-[1.02] hover:bg-paddy-900"
        >
          <Sparkles className="h-4 w-4 text-harvest-400" />
          <span>Ask GoviMind AI</span>
        </button>
      )}

      {/* Agent Panel */}
      {open && (
        <aside
          aria-label="GoviMind AI Agent"
          className="fixed bottom-4 right-4 z-50 flex h-[min(600px,calc(100vh-2rem))] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-paddy-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-paddy-600 text-harvest-400">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold">GoviMind AI Agent</h2>
                  <Badge variant="amber" className="text-[10px]">
                    {engineLabel === "gemini-enhanced"
                      ? "Gemini + DB"
                      : engineLabel === "offline-agent"
                        ? "Offline Agent"
                        : "Local DB Agent"}
                  </Badge>
                </div>
                <p className="text-[11px] text-paddy-200">
                  Tool-augmented Sri Lanka Agri Advisor
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="rounded-lg p-1.5 text-paddy-200 hover:bg-white/10 hover:text-white"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                title="Close AI Agent"
                aria-label="Close AI Agent"
                className="rounded-lg p-1.5 text-paddy-200 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    msg.role === "user"
                      ? "bg-paddy-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {msg.role === "user" ? msg.content : renderFormattedText(msg.content)}
                </div>

                {/* Executed Tool Calls */}
                {msg.tool_calls && msg.tool_calls.length > 0 && (
                  <div className="mt-1.5 flex max-w-[92%] flex-wrap gap-1">
                    {msg.tool_calls.map((tc, idx) => (
                      <span
                        key={`${tc.tool}-${idx}`}
                        title={tc.result_summary}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600"
                      >
                        <Wrench className="h-2.5 w-2.5 text-paddy-600" />
                        {tc.tool}
                      </span>
                    ))}
                  </div>
                )}

                {/* Navigation Actions */}
                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.actions.map((act, idx) => (
                      <button
                        key={`${act.page}-${idx}`}
                        type="button"
                        onClick={() => onNavigate(act.page)}
                        className="inline-flex items-center gap-1 rounded-lg bg-paddy-50 px-2.5 py-1 text-[11px] font-bold text-paddy-700 ring-1 ring-paddy-200 transition hover:bg-paddy-100"
                      >
                        {act.label}
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Prompt Suggestions */}
                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.suggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => void sendMessage(sug)}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-paddy-400 hover:text-paddy-700"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Cpu className="h-3.5 w-3.5 animate-pulse text-paddy-600" />
                <span>GoviMind AI is querying DEC & storage tools...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about prices, 1000kg Tomato profit, cold hubs..."
              maxLength={1000}
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-paddy-500 focus:outline-none focus:ring-2 focus:ring-paddy-500/20"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message to AI agent"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-paddy-600 text-white shadow-sm transition hover:bg-paddy-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
};
