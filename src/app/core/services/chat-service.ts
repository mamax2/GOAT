import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import type { ChatConversation, ChatMessage } from '../models/chat.model';

export interface GetConversationsResponse {
  success: boolean;
  data: ChatConversation[];
}

export interface GetMessagesResponse {
  success: boolean;
  data: ChatMessage[];
}

export interface SendMessageResponse {
  success: boolean;
  message: ChatMessage;
}

export interface CreateConversationResponse {
  success: boolean;
  conversation_id: number;
}

export interface MarkConversationReadResponse {
  success: boolean;
  marked_count: number;
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private baseUrl = 'http://localhost:8888/goat/api/';

  private totalUnreadSubject = new BehaviorSubject<number>(0);
  totalUnread$ = this.totalUnreadSubject.asObservable();

  private isViewingChat = false;

  private readConversationIds = new Set<number>();

  constructor(private http: HttpClient) {}

  getTotalUnread(): number {
    return this.totalUnreadSubject.value;
  }

  setViewingChat(viewing: boolean): void {
    this.isViewingChat = viewing;
    if (viewing) this.totalUnreadSubject.next(0);
  }

  clearUnread(): void {
    this.totalUnreadSubject.next(0);
  }

  refreshUnreadCount(): void {
    this.getConversations().subscribe();
  }

  markConversationAsRead(
    conversationId: number,
  ): Observable<MarkConversationReadResponse | null> {
    this.readConversationIds.add(conversationId);
    return this.http
      .post<MarkConversationReadResponse>(
        this.baseUrl + 'mark_conversation_read.php',
        { conversation_id: conversationId },
        { withCredentials: true },
      )
      .pipe(catchError(() => of(null)));
  }

  /** Segna tutte le chat come lette (azzera i non letti lato server). */
  markAllChatsAsRead(): Observable<unknown> {
    return this.http
      .post(
        this.baseUrl + 'mark_all_chats_read.php',
        {},
        {
          withCredentials: true,
          responseType: 'json',
        },
      )
      .pipe(catchError(() => of(null)));
  }

  getConversation(conversationId: number): Observable<ChatConversation | null> {
    return this.http
      .get<{
        success: boolean;
        data: ChatConversation;
      }>(`${this.baseUrl}get_conversation.php?conversation_id=${conversationId}`, { withCredentials: true })
      .pipe(
        map((res) => (res?.success && res?.data ? res.data : null)),
        catchError(() => of(null)),
      );
  }

  getConversations(): Observable<ChatConversation[]> {
    return this.http
      .get<GetConversationsResponse>(this.baseUrl + 'get_conversations.php', {
        withCredentials: true,
      })
      .pipe(
        map((res) => (res?.success && res?.data ? res.data : [])),
        map((list) =>
          list.map((c) => ({
            ...c,
            unread_count: this.readConversationIds.has(c.conversation_id)
              ? 0
              : c.unread_count || 0,
          })),
        ),
        tap((list) => {
          if (!this.isViewingChat) {
            const total = list.reduce((s, c) => s + (c.unread_count || 0), 0);
            this.totalUnreadSubject.next(total);
          }
        }),
        catchError(() => of([])),
      );
  }

  getMessages(conversationId: number): Observable<ChatMessage[]> {
    return this.http
      .get<GetMessagesResponse>(
        `${this.baseUrl}get_messages.php?conversation_id=${conversationId}`,
        { withCredentials: true },
      )
      .pipe(
        map((res) => (res?.success && res?.data ? res.data : [])),
        map((list) =>
          list.map((m: any) => ({
            ...m,
            sender_id:
              m.sender_id ?? m.user_id ?? m.from_user_id ?? m.sender_id,
          })),
        ),
        catchError(() => of([])),
      );
  }

  sendMessage(
    conversationId: number,
    text: string,
  ): Observable<SendMessageResponse | null> {
    return this.http
      .post<SendMessageResponse>(
        this.baseUrl + 'send_message.php',
        { conversation_id: conversationId, text: text.trim() },
        { withCredentials: true },
      )
      .pipe(catchError(() => of(null)));
  }

  getOrCreateConversation(matchId: number): Observable<number | null> {
    return this.http
      .post<CreateConversationResponse>(
        this.baseUrl + 'get_or_create_conversation.php',
        { match_id: matchId },
        { withCredentials: true },
      )
      .pipe(
        map((res) =>
          res?.success && res?.conversation_id ? res.conversation_id : null,
        ),
        catchError(() => of(null)),
      );
  }
}
