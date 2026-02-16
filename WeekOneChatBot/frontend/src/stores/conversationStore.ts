import { create } from "zustand";
import type { Conversation, Message } from "../types";
import { apiFetch, API_BASE } from "../services/api";

interface ConversationState {
  conversations: Conversation[];
  currentId: string | null;
  messages: Message[];
  isGenerating: boolean;
  isThinkingPhase: boolean;

  fetchConversations: () => Promise<void>;
  selectConversation: (id: string) => Promise<void>;
  createConversation: (title?: string) => Promise<string>;
  renameConversation: (id: string, title: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;

  setMessages: (msgs: Message[]) => void;
  addMessage: (msg: Message) => void;
  updateLastAssistantMessage: (content: string, thinking?: string) => void;
  setIsGenerating: (v: boolean) => void;
  setIsThinkingPhase: (v: boolean) => void;

  sendMessage: (content: string, thinking?: boolean) => Promise<void>;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  conversations: [],
  currentId: null,
  messages: [],
  isGenerating: false,
  isThinkingPhase: false,

  fetchConversations: async () => {
    const res = await apiFetch("/conversations");
    const data: Conversation[] = await res.json();
    set({ conversations: data });
  },

  selectConversation: async (id: string) => {
    set({ currentId: id, messages: [] });
    const res = await apiFetch(`/conversations/${id}/messages`);
    const data: Message[] = await res.json();
    set({ messages: data });
  },

  createConversation: async (title = "新对话") => {
    const res = await apiFetch("/conversations", {
      method: "POST",
      body: JSON.stringify({ title }),
    });
    const conv: Conversation = await res.json();
    set((s) => ({
      conversations: [conv, ...s.conversations],
      currentId: conv.id,
      messages: [],
    }));
    return conv.id;
  },

  renameConversation: async (id: string, title: string) => {
    await apiFetch(`/conversations/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    });
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === id ? { ...c, title, updatedAt: new Date().toISOString() } : c
      ),
    }));
  },

  deleteConversation: async (id: string) => {
    await apiFetch(`/conversations/${id}`, { method: "DELETE" });
    set((s) => {
      const conversations = s.conversations.filter((c) => c.id !== id);
      const currentId = s.currentId === id ? null : s.currentId;
      const messages = s.currentId === id ? [] : s.messages;
      return { conversations, currentId, messages };
    });
  },

  setMessages: (msgs) => set({ messages: msgs }),

  addMessage: (msg) => {
    set((s) => ({ messages: [...s.messages, msg] }));
  },

  updateLastAssistantMessage: (content, thinking) => {
    set((s) => {
      const msgs = [...s.messages];
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === "assistant") {
          msgs[i] = {
            ...msgs[i],
            content,
            thinking: thinking !== undefined ? thinking : msgs[i].thinking,
          };
          break;
        }
      }
      return { messages: msgs };
    });
  },

  setIsGenerating: (v) => set({ isGenerating: v }),
  setIsThinkingPhase: (v) => set({ isThinkingPhase: v }),

  sendMessage: async (content: string, thinking = false) => {
    const {
      currentId,
      addMessage,
      updateLastAssistantMessage,
      setIsGenerating,
      setIsThinkingPhase,
      createConversation,
      fetchConversations,
    } = get();

    let convId = currentId;
    if (!convId) {
      convId = await createConversation();
    }

    const userMsg: Message = {
      id: "temp-user-" + Date.now(),
      conversationId: convId,
      role: "user",
      content,
      createdAt: new Date().toISOString(),
    };
    addMessage(userMsg);

    const assistantMsg: Message = {
      id: "temp-assistant-" + Date.now(),
      conversationId: convId,
      role: "assistant",
      content: "",
      thinking: "",
      createdAt: new Date().toISOString(),
    };
    addMessage(assistantMsg);

    setIsGenerating(true);
    if (thinking) {
      setIsThinkingPhase(true);
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/conversations/${convId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content, stream: true, thinking }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";
      let fullContent = "";
      let fullThinking = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr);
            if (event.type === "thinking") {
              fullThinking += event.delta;
              setIsThinkingPhase(true);
              updateLastAssistantMessage(fullContent, fullThinking);
            } else if (event.type === "content") {
              fullContent += event.delta;
              setIsThinkingPhase(false);
              updateLastAssistantMessage(fullContent, fullThinking);
            } else if (event.type === "done") {
              // done
            }
          } catch {
            // skip
          }
        }
      }

      await fetchConversations();
    } catch (err) {
      updateLastAssistantMessage(
        `请求失败：${err instanceof Error ? err.message : "未知错误"}`,
        undefined
      );
    } finally {
      setIsGenerating(false);
      setIsThinkingPhase(false);
    }
  },
}));
