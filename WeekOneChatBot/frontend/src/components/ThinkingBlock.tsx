import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChevronDown, ChevronRight, Brain, Loader } from "lucide-react";

interface Props {
  thinking: string;
  isStreaming?: boolean;
}

export default function ThinkingBlock({ thinking, isStreaming = false }: Props) {
  const [expanded, setExpanded] = useState(true);

  if (!thinking && !isStreaming) return null;

  return (
    <div className="mb-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1.5 text-xs text-amber-700 hover:text-amber-900 transition cursor-pointer py-1"
      >
        {isStreaming ? (
          <Loader className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Brain className="w-3.5 h-3.5" />
        )}
        <span>{isStreaming ? "正在思考..." : "思考过程"}</span>
        {expanded ? (
          <ChevronDown className="w-3 h-3" />
        ) : (
          <ChevronRight className="w-3 h-3" />
        )}
      </button>
      {expanded && (
        <div className="mt-1 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-slate-700 leading-relaxed max-h-80 overflow-y-auto">
          {thinking ? (
            <div className="prose prose-sm max-w-none prose-amber">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {thinking}
              </ReactMarkdown>
            </div>
          ) : (
            <span className="text-amber-500 italic">思考中...</span>
          )}
        </div>
      )}
    </div>
  );
}
