export interface ChatOtherUser {
  id: number;
  name: string;
  avatar_url: string | null;
}

export interface ChatConversation {
  conversation_id: number;
  match_id: number;
  other_user: ChatOtherUser;
  last_message?: {
    text: string;
    created_at: string;
    is_mine: boolean;
  } | null;
  unread_count: number;
  /** titolo annuncio per contesto */
  announcement_title?: string;
}

export interface ChatMessage {
  id: number;
  sender_id: number;
  text: string;
  created_at: string;
}
