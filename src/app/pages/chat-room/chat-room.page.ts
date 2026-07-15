import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  ViewChild,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, interval } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';
import { ChatService } from 'src/app/core/services/chat-service';
import { AuthService } from 'src/app/core/services/auth-service';
import type {
  ChatConversation,
  ChatMessage,
} from 'src/app/core/models/chat.model';

function getSenderId(msg: ChatMessage): number | undefined {
  const m = msg as ChatMessage & { user_id?: number; from_user_id?: number };
  return m.sender_id ?? m.user_id ?? m.from_user_id;
}

@Component({
  selector: 'app-chat-room',
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
  templateUrl: './chat-room.page.html',
  styleUrls: ['./chat-room.page.scss'],
})
export class ChatRoomPage implements OnInit, OnDestroy {
  @ViewChild('content') ionContent: any;

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private chatService = inject(ChatService);
  private authService = inject(AuthService);
  private destroy$ = new Subject<void>();

  conversationId: number | null = null;
  conversation = signal<ChatConversation | null>(null);
  messages = signal<ChatMessage[]>([]);
  loading = signal(true);
  sending = signal(false);
  inputText = '';

  currentUserId = computed(() => this.authService.currentUser?.id ?? null);

  isMine(msg: ChatMessage): boolean {
    const myId = this.currentUserId();
    if (myId == null) return false;
    const senderId = getSenderId(msg);
    return Number(senderId) === Number(myId);
  }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigate(['/chat']);
      return;
    }
    this.conversationId = +id;

    this.chatService.setViewingChat(true);
    this.chatService.clearUnread();

    this.chatService
      .getConversation(this.conversationId)
      .pipe(takeUntil(this.destroy$))
      .subscribe((c) => {
        this.conversation.set(c);
      });

    const loadMessages = () => {
      const cid = this.conversationId;
      if (cid == null) return;
      this.chatService
        .getMessages(cid)
        .pipe(takeUntil(this.destroy$))
        .subscribe((list) => {
          const myId = this.currentUserId();
          if (list.length > 0) {
            const first = list[0] as unknown as Record<string, unknown>;
          }
          this.messages.set(list);
          this.loading.set(false);
          setTimeout(() => this.scrollToBottom(), 100);
        });
    };

    if (this.currentUserId() != null) {
      loadMessages();
    } else {
      this.authService
        .me()
        .then(() => loadMessages())
        .catch(() => loadMessages());
    }

    const cid = this.conversationId;
    if (cid != null) {
      interval(1000)
        .pipe(
          takeUntil(this.destroy$),
          switchMap(() => this.chatService.getMessages(cid)),
        )
        .subscribe((list) => {
          const prevLen = this.messages().length;
          this.messages.set(list);
          if (list.length > prevLen)
            setTimeout(() => this.scrollToBottom(), 100);
        });
    }
  }

  ionViewDidEnter() {
    if (this.conversationId != null) {
      this.chatService.markConversationAsRead(this.conversationId).subscribe();
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  back() {
    this.router.navigate(['/chat']);
  }

  send() {
    const text = this.inputText.trim();
    if (!text || !this.conversationId || this.sending()) return;

    const currentUser = this.authService.currentUser;
    const userId = currentUser?.id ?? 0;

    const optimisticMsg: ChatMessage = {
      id: -Date.now(),
      sender_id: userId,
      text,
      created_at: new Date().toISOString(),
    };

    this.sending.set(true);
    this.inputText = '';

    this.messages.update((list) => [...list, optimisticMsg]);
    setTimeout(() => this.scrollToBottom(), 50);

    this.chatService
      .sendMessage(this.conversationId, text)
      .pipe(takeUntil(this.destroy$))
      .subscribe((res) => {
        this.sending.set(false);
        const raw = res?.message ?? (res as any)?.data;
        if (res?.success && raw && typeof raw === 'object') {
          const saved: ChatMessage = {
            id: raw.id ?? optimisticMsg.id,
            sender_id: raw.sender_id ?? userId,
            text: raw.text ?? text,
            created_at: raw.created_at ?? optimisticMsg.created_at,
          };
          this.messages.update((list) =>
            list.map((m) => (m.id === optimisticMsg.id ? saved : m)),
          );
        }
      });
  }

  private scrollToBottom() {
    try {
      this.ionContent?.scrollToBottom(200);
    } catch {}
  }

  formatTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleTimeString('it-IT', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  otherName(): string {
    const c = this.conversation();
    return c?.other_user?.name ?? 'Chat';
  }

  otherInitials(): string {
    const value = this.otherName().trim();
    if (!value || value === 'Chat') return 'C';

    const parts = value.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }

    return value.slice(0, 2).toUpperCase();
  }
}
