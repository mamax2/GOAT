import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { MatchService, Match } from 'src/app/core/services/match-service';
import { ChatService } from 'src/app/core/services/chat-service';
import { HeroProfileLinkComponent } from 'src/app/components/hero-profile-link/hero-profile-link.component';

@Component({
  selector: 'app-match',
  standalone: true,
  imports: [IonicModule, CommonModule, HeroProfileLinkComponent],
  templateUrl: './match.page.html',
  styleUrls: ['./match.page.scss'],
})
export class MatchPage implements OnInit {
  private router = inject(Router);
  private service = inject(MatchService);
  private chatService = inject(ChatService);

  activeTab: 'pending' | 'confirmed' = 'pending';

  matches: Match[] = [];
  loading = true;

  get filtered(): Match[] {
    return this.matches.filter((m) => m.match_status === this.activeTab);
  }
  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.service.getMyMatches().subscribe({
      next: (res) => {
        this.matches = res.data ?? [];
        this.loading = false;
      },
      error: () => {
        alert('Errore caricamento match');
        this.loading = false;
      },
    });
  }

  showCode(match: Match) {
    alert(`Codice di convalida:\n${match.validation_code}`);
  }

  switchTab(tab: 'pending' | 'confirmed') {
    this.activeTab = tab;
  }

  badgeLabel(status: Match['match_status']) {
    return status === 'pending'
      ? 'IN ATTESA'
      : status === 'confirmed'
      ? 'CONFERMATO'
      : 'RIFIUTATO';
  }

  openChat(m: Match) {
    this.chatService.getOrCreateConversation(m.match_id).subscribe({
      next: (id) => {
        if (id != null) this.router.navigate(['/chat', id]);
        else alert('Impossibile aprire la chat.');
      },
      error: () => alert('Errore apertura chat.'),
    });
  }
}
