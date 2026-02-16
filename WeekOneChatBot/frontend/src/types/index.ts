export interface User {
  id: string;
  username: string;
  email: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: string;
  thinking?: string; // model reasoning/thinking process
  createdAt: string;
}
