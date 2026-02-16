import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Copy, RefreshCw, User, Bot } from "lucide-react";
import ThinkingBlock from "./ThinkingBlock";
import type { Message } from "../types";

interface Props {
  message: Message;
  isLast: boolean;
  isStreaming?: boolean;
  isThinkingPhase?: boolean;
  onRegenerate?: () => void;
}

export default function MessageItem({
  message,
  isLast,
  isStreaming = false,
  isThinkingPhase = false,
  onRegenerate,
}: Props) {
  const isUser = message.role === "user";

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
  };

  const showThinking = message.thinking || (isStreaming && isThinkingPhase);

  return (
    <div className={`flex gap-3 px-4 py-5 ${isUser ? "justify-end" : ""}`}>
      {!isUser && (
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shrink-0 mt-0.5 shadow-md shadow-indigo-500/20">
          <Bot className="w-4.5 h-4.5 text-white" />
        </div>
      )}

      <div
        className={`max-w-[75%] ${
          isUser
            ? "bg-gradient-to-br from-indigo-500 to-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-lg shadow-indigo-500/15"
            : "bg-white/80 backdrop-blur-sm border border-slate-200/80 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm"
        }`}
      >
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
        ) : (
          <>
            {showThinking && (
              <ThinkingBlock
                thinking={message.thinking || ""}
                isStreaming={isStreaming && isThinkingPhase}
              />
            )}
            {message.content ? (
              <div className="prose text-sm leading-relaxed max-w-none text-slate-800">
                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                  {message.content}
                </ReactMarkdown>
              </div>
            ) : (
              isStreaming && !isThinkingPhase && (
                <span className="text-indigo-400 text-sm animate-pulse">▍</span>
              )
            )}
            {!isStreaming && message.content && (
              <div className="flex items-center gap-1 mt-2.5 -ml-1 pt-1.5 border-t border-slate-100">
                <button
                  onClick={handleCopy}
                  className="p-1.5 text-slate-300 hover:text-slate-500 rounded-lg transition cursor-pointer hover:bg-slate-50"
                  title="复制"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                {isLast && onRegenerate && (
                  <button
                    onClick={onRegenerate}
                    className="p-1.5 text-slate-300 hover:text-slate-500 rounded-lg transition cursor-pointer hover:bg-slate-50"
                    title="重新生成"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {isUser && (
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 shadow-md shadow-violet-500/20">
          <User className="w-4.5 h-4.5 text-white" />
        </div>
      )}
    </div>
  );
}
