import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { ChatService } from 'src/app/core/services/chat-service';
import type { ChatConversation } from 'src/app/core/models/chat.model';
import { HeroProfileLinkComponent } from 'src/app/components/hero-profile-link/hero-profile-link.component';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [IonicModule, CommonModule, HeroProfileLinkComponent],
  templateUrl: './chat.page.html',
  styleUrls: ['./chat.page.scss'],
})
export class ChatPage implements OnInit {
  private router = inject(Router);
  private chatService = inject(ChatService);

  conversations: ChatConversation[] = [];
  loading = true;

  ngOnInit() {
    this.chatService.setViewingChat(true);
    this.chatService.clearUnread();
    this.chatService.markAllChatsAsRead().subscribe();
    this.load();
  }

  ionViewWillEnter() {
    this.load();
  }

  load() {
    this.loading = true;
    this.chatService.getConversations().subscribe({
      next: (list) => {
        this.conversations = list;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  openConversation(c: ChatConversation) {
    this.router.navigate(['/chat', c.conversation_id]);
  }

  formatTime(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString('it-IT', {
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    return d.toLocaleDateString('it-IT', {
      day: '2-digit',
      month: '2-digit',
    });
  }

  getInitials(name?: string | null): string {
    const value = (name || '').trim();
    if (!value) return '?';

    const parts = value.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }

    return value.slice(0, 2).toUpperCase();
  }
}
