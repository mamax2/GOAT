import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonContent,
  IonButton,
  IonModal,
  IonToolbar,
  IonTitle,
  IonButtons,
} from '@ionic/angular/standalone';

import { Router } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth-service';
import { AnnouncementsService } from 'src/app/core/services/announcements-service';
import { Announcement } from 'src/app/core/models/announcement.model';
import { HeroProfileLinkComponent } from 'src/app/components/hero-profile-link/hero-profile-link.component';

@Component({
  standalone: true,
  selector: 'app-home',
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonContent,
    IonButton,
    IonModal,
    IonToolbar,
    IonTitle,
    IonButtons,
    HeroProfileLinkComponent,
  ],
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
})
export class HomePage implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  private announcementsService = inject(AnnouncementsService);

  title = '';

  // ANNUNCI
  activeTab: 'richiesta' | 'offerta' | 'lastminute' = 'richiesta';
  announcements: Announcement[] = [];
  loading = true;

  detailOpen = false;
  detailLoading = false;
  detail: Announcement | null = null;

  constructor() {}

  ngOnInit() {
    this.loadAnnouncements();
  }

  isUrgent(a: Announcement): boolean {
    if (!a.expires_at) return false;

    const today = new Date().toISOString().slice(0, 10);
    return a.expires_at.startsWith(today);
  }

  goToAnnouncement() {
    this.router.navigateByUrl('/new-announcement');
  }

  changeTab(tab: 'richiesta' | 'offerta' | 'lastminute') {
    this.activeTab = tab;
    this.loadAnnouncements();
  }

  loadAnnouncements() {
    this.loading = true;
    this.announcementsService
      .getAnnouncements(this.activeTab)
      .subscribe((res) => {
        this.announcements = res.data;
        this.loading = false;
      });
  }

  onCtaClick(a: Announcement, ev: Event) {
    ev.stopPropagation();
    this.announcementsService.joinAnnouncement(a.id).subscribe({
      next: () => {
        a.remaining_spots--;

        alert('Operazione riuscita');
      },
      error: (err) => {
        alert(err?.error?.error || 'Errore durante l’operazione');
      },
    });
  }

  openDetail(a: Announcement) {
    this.detailOpen = true;
    this.detailLoading = true;
    this.detail = null;
    this.announcementsService.getAnnouncement(a.id).subscribe({
      next: (res) => {
        this.detail = res.data;
        this.detailLoading = false;
      },
      error: () => {
        this.detailLoading = false;
        this.detail = { ...a };
      },
    });
  }

  closeDetail() {
    this.detailOpen = false;
    this.detail = null;
  }

  formatAvailabilityDate(raw: string): string {
    if (!raw) return '';
    const d = raw.includes('T') ? raw.split('T')[0] : raw.substring(0, 10);
    const parts = d.split('-').map(Number);
    if (parts.length !== 3) return raw;
    const [y, m, day] = parts;
    return new Date(y, m - 1, day).toLocaleDateString('it-IT', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
}
