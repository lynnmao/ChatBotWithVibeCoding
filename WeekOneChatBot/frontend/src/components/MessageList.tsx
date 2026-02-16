import { useEffect, useRef } from "react";
import { useConversationStore } from "../stores/conversationStore";
import MessageItem from "./MessageItem";
import { MessageSquare, Sparkles } from "lucide-react";

export default function MessageList() {
  const messages = useConversationStore((s) => s.messages);
  const currentId = useConversationStore((s) => s.currentId);
  const isGenerating = useConversationStore((s) => s.isGenerating);
  const isThinkingPhase = useConversationStore((s) => s.isThinkingPhase);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!currentId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center mb-5 shadow-xl shadow-indigo-500/20">
          <MessageSquare className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 tracking-tight">WeekOneChatBot</h2>
        <p className="text-sm text-slate-400 mt-2">AI 智能对话系统</p>
        <div className="flex items-center gap-4 mt-6">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs">
            <MessageSquare className="w-3 h-3" /> 对话模式
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-600 rounded-lg text-xs">
            <Sparkles className="w-3 h-3" /> 推理模式
          </div>
        </div>
        <p className="text-xs text-slate-300 mt-4">选择一个对话或新建对话开始聊天</p>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-cyan-400/10 flex items-center justify-center mb-4">
          <MessageSquare className="w-8 h-8 text-indigo-300" />
        </div>
        <p className="text-sm text-slate-400">发送一条消息开始对话</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto py-4">
        {messages.map((msg, idx) => {
          const isLastAssistant =
            idx === messages.length - 1 && msg.role === "assistant";
          return (
            <MessageItem
              key={msg.id}
              message={msg}
              isLast={isLastAssistant}
              isStreaming={isLastAssistant && isGenerating}
              isThinkingPhase={isLastAssistant && isGenerating && isThinkingPhase}
              onRegenerate={() => {
                console.log("regenerate");
              }}
            />
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
