import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonInput,
  IonLabel,
  IonList,
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { AuthService, AuthUser } from 'src/app/core/services/auth-service';

@Component({
  selector: 'app-profile-edit',
  templateUrl: './profile-edit.page.html',
  styleUrls: ['./profile-edit.page.scss'],
  standalone: true,
  imports: [
    IonList,
    IonLabel,
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonInput,
  ],
})
export class ProfileEditPage {
  private auth = inject(AuthService);
  private router = inject(Router);

  user!: AuthUser;

  name = '';
  main_subject = '';
  avatar_url = '';

  get initials(): string {
    const value = this.name.trim();
    if (!value) return '?';

    const parts = value.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }

    return value.slice(0, 2).toUpperCase();
  }

  get avatarPreview(): string {
    return this.avatar_url.trim();
  }

  async ngOnInit() {
    const res = await this.auth.me();
    this.user = res.user;

    this.name = this.user.name;
    this.main_subject = this.user.main_subject || '';
    this.avatar_url = this.user.avatar_url || '';
  }

  async save() {
    try {
      await this.auth.updateProfile({
        name: this.name,
        main_subject: this.main_subject,
        avatar_url: this.avatar_url,
      });

      this.router.navigateByUrl('/profile', { replaceUrl: true });
    } catch (err) {
      console.error(err);
      alert('Errore aggiornando il profilo');
    }
  }

  cancel() {
    this.router.navigateByUrl('/profile');
  }
}
