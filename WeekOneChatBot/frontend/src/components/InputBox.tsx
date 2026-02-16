import { useState, useRef, useEffect } from "react";
import { useConversationStore } from "../stores/conversationStore";
import { Send, Square, Brain, MessageCircle, Sparkles } from "lucide-react";

export default function InputBox() {
  const [input, setInput] = useState("");
  const [thinkingMode, setThinkingMode] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const currentId = useConversationStore((s) => s.currentId);
  const isGenerating = useConversationStore((s) => s.isGenerating);
  const sendMessage = useConversationStore((s) => s.sendMessage);
  const setIsGenerating = useConversationStore((s) => s.setIsGenerating);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 160) + "px";
    }
  }, [input]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isGenerating) return;
    setInput("");
    await sendMessage(text, thinkingMode);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="bg-gradient-to-t from-slate-100 to-transparent px-4 pt-2 pb-4">
      <div className="max-w-3xl mx-auto">
        {/* Mode switcher */}
        <div className="flex items-center gap-2 mb-2.5">
          <div className="flex bg-white/80 backdrop-blur-sm rounded-xl p-1 border border-slate-200/80 shadow-sm">
            <button
              onClick={() => setThinkingMode(false)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                !thinkingMode
                  ? "bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-500/20"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              对话模式
            </button>
            <button
              onClick={() => setThinkingMode(true)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                thinkingMode
                  ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/20"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Brain className="w-3.5 h-3.5" />
              推理模式
            </button>
          </div>
          {thinkingMode && (
            <div className="flex items-center gap-1 text-xs text-amber-600">
              <Sparkles className="w-3 h-3" />
              <span>深度思考已开启</span>
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="flex items-end gap-2 bg-white/90 backdrop-blur-sm border border-slate-200/80 rounded-2xl p-2 shadow-lg shadow-slate-200/50">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              currentId
                ? thinkingMode
                  ? "输入问题，模型将先思考再回答..."
                  : "输入消息，Enter 发送，Shift+Enter 换行"
                : "输入消息开始新对话..."
            }
            rows={1}
            className="flex-1 resize-none px-3 py-2 text-sm focus:outline-none leading-relaxed bg-transparent placeholder-slate-400"
          />
          {isGenerating ? (
            <button
              onClick={() => setIsGenerating(false)}
              className="p-2.5 bg-red-500 text-white rounded-xl hover:bg-red-600 transition shrink-0 cursor-pointer shadow-md shadow-red-500/20"
              title="停止生成"
            >
              <Square className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className={`p-2.5 text-white rounded-xl disabled:opacity-20 disabled:cursor-not-allowed transition shrink-0 cursor-pointer ${
                thinkingMode
                  ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-md shadow-amber-500/20"
                  : "bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 shadow-md shadow-indigo-500/20"
              }`}
              title="发送"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
