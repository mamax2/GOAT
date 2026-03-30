import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { AuthService, AuthUser } from 'src/app/core/services/auth-service';

@Component({
  standalone: true,
  selector: 'app-hero-profile-link',
  imports: [CommonModule],
  templateUrl: './hero-profile-link.component.html',
  styleUrls: ['./hero-profile-link.component.scss'],
})
export class HeroProfileLinkComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  avatarSrc: string | null = null;
  displayName = 'Profilo';

  constructor() {
    this.applyUser(this.auth.currentUser);
    this.auth.user$.subscribe((u) => this.applyUser(u));
  }

  private applyUser(u: AuthUser | null) {
    if (!u) {
      this.avatarSrc = null;
      this.displayName = 'Profilo';
      return;
    }
    this.displayName = u.name?.trim() || 'Profilo';
    const raw = u.avatar_url?.trim();
    this.avatarSrc = raw && raw.length > 0 ? raw : null;
  }

  goToProfile() {
    this.router.navigateByUrl('/profile');
  }

  onAvatarError() {
    this.avatarSrc = null;
  }
}
