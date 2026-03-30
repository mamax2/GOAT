import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { AnnouncementsService } from 'src/app/core/services/announcements-service';
import type { Announcement } from 'src/app/core/models/announcement.model';
import { HeroProfileLinkComponent } from 'src/app/components/hero-profile-link/hero-profile-link.component';

@Component({
  selector: 'app-annunci',
  standalone: true,
  imports: [IonicModule, CommonModule, HeroProfileLinkComponent],
  templateUrl: './annunci.page.html',
  styleUrls: ['./annunci.page.scss'],
})
export class AnnunciPage implements OnInit {
  private router = inject(Router);
  private service = inject(AnnouncementsService);

  activeTab: 'seguiti' | 'pubblicati' = 'pubblicati';
  annunci: Announcement[] = [];
  loading = false;

  detailOpen = false;
  detailLoading = false;
  detail: Announcement | null = null;

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;

    const req =
      this.activeTab === 'pubblicati'
        ? this.service.getPublished()
        : this.service.getFollowed();

    req.subscribe({
      next: (res) => {
        this.annunci = res.data;
        this.loading = false;
      },
      error: () => {
        alert('Errore caricamento annunci');
        this.loading = false;
      },
    });
  }

  switchTab(tab: 'seguiti' | 'pubblicati') {
    this.activeTab = tab;
    this.annunci = [];
    this.load();
  }

  goToAnnouncement() {
    this.router.navigateByUrl('/new-announcement');
  }

  edit(id: number) {
    this.router.navigateByUrl(`/edit-announcement/${id}`);
  }

  delete(id: number) {
    if (!confirm('Eliminare annuncio?')) return;

    this.service.deleteAnnouncement(id).subscribe({
      next: () => {
        alert('Annuncio eliminato');
        this.load();
      },
      error: (err) => {
        console.error(err);
        alert('Non puoi eliminare questo annuncio');
      },
    });
  }

  leave(id: number) {
    this.service.leaveAnnouncement(id).subscribe({
      next: () => {
        alert('Hai abbandonato l’annuncio');
        this.load();
      },
      error: (err) => {
        console.error(err);
        alert('Errore durante l’operazione');
      },
    });
  }

  openDetail(a: Announcement, ev?: Event) {
    ev?.stopPropagation();
    this.detailOpen = true;
    this.detailLoading = true;
    this.detail = null;
    this.service.getAnnouncement(a.id).subscribe({
      next: (res) => {
        this.detail = (res as { data: Announcement }).data;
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
