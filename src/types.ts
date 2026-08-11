export interface ChatMessage {
  id: string;
  username: string;
  text: string;
  timestamp: number;
}

export interface ServerToClientEvents {
  message: (msg: ChatMessage) => void;
  history: (messages: ChatMessage[]) => void;
  users: (usernames: string[]) => void;
  system: (text: string) => void;
  error: (text: string) => void;
}

export interface ClientToServerEvents {
  join: (username: string) => void;
  chat: (text: string) => void;
}

export interface SocketData {
  username?: string;
}
