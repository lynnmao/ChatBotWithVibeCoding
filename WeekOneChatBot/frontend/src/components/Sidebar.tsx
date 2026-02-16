import { useState, useEffect } from "react";
import { useConversationStore } from "../stores/conversationStore";
import { useAuthStore } from "../stores/authStore";
import {
  Plus,
  MessageSquare,
  Pencil,
  Trash2,
  Check,
  X,
  LogOut,
} from "lucide-react";

export default function Sidebar() {
  const conversations = useConversationStore((s) => s.conversations);
  const currentId = useConversationStore((s) => s.currentId);
  const selectConversation = useConversationStore((s) => s.selectConversation);
  const createConversation = useConversationStore((s) => s.createConversation);
  const renameConversation = useConversationStore((s) => s.renameConversation);
  const deleteConversation = useConversationStore((s) => s.deleteConversation);
  const fetchConversations = useConversationStore((s) => s.fetchConversations);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const startRename = (id: string, title: string) => {
    setEditingId(id);
    setEditTitle(title);
  };

  const confirmRename = async () => {
    if (editingId && editTitle.trim()) {
      await renameConversation(editingId, editTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <aside className="w-72 bg-gradient-to-b from-[#0f0f23] to-[#0a0a1a] text-white flex flex-col h-full border-r border-white/[0.06]">
      {/* Header */}
      <div className="p-4">
        <div className="flex items-center gap-2.5 mb-4 px-1">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-md shadow-indigo-500/20">
            <MessageSquare className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white/90">WeekOneChatBot</span>
        </div>
        <button
          onClick={() => createConversation()}
          className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] transition text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4 text-indigo-400" />
          <span className="text-white/70">新建对话</span>
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto px-3 space-y-0.5">
        {conversations.map((conv) => (
          <div
            key={conv.id}
            className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-sm transition ${
              conv.id === currentId
                ? "bg-indigo-500/15 border border-indigo-500/20"
                : "hover:bg-white/[0.05] border border-transparent"
            }`}
            onClick={() => {
              if (editingId !== conv.id) selectConversation(conv.id);
            }}
          >
            <MessageSquare className={`w-4 h-4 shrink-0 ${
              conv.id === currentId ? "text-indigo-400" : "text-white/20"
            }`} />

            {editingId === conv.id ? (
              <div className="flex-1 flex items-center gap-1">
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && confirmRename()}
                  className="flex-1 bg-white/[0.08] text-white text-sm px-2 py-0.5 rounded-lg outline-none border border-white/[0.1]"
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                />
                <button onClick={(e) => { e.stopPropagation(); confirmRename(); }} className="cursor-pointer">
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); setEditingId(null); }} className="cursor-pointer">
                  <X className="w-3.5 h-3.5 text-white/30" />
                </button>
              </div>
            ) : (
              <>
                <span className={`flex-1 truncate ${
                  conv.id === currentId ? "text-white/90" : "text-white/50"
                }`}>{conv.title}</span>
                <div className="hidden group-hover:flex items-center gap-0.5">
                  <button
                    onClick={(e) => { e.stopPropagation(); startRename(conv.id, conv.title); }}
                    className="p-1 hover:bg-white/[0.1] rounded-lg cursor-pointer"
                  >
                    <Pencil className="w-3 h-3 text-white/30" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}
                    className="p-1 hover:bg-red-500/20 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3 text-white/30" />
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* User footer */}
      <div className="p-4 border-t border-white/[0.06]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-xs font-bold shadow-md shadow-violet-500/20">
              {user?.username?.charAt(0).toUpperCase() || "U"}
            </div>
            <div>
              <p className="text-sm font-medium text-white/80 truncate max-w-[120px]">
                {user?.username || "用户"}
              </p>
              <p className="text-xs text-white/25">在线</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="p-2 hover:bg-white/[0.06] rounded-xl transition cursor-pointer"
            title="退出登录"
          >
            <LogOut className="w-4 h-4 text-white/30" />
          </button>
        </div>
      </div>
    </aside>
  );
}
