import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonModal,
  IonToolbar,
  IonIcon,
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth-service';
import {
  WalletService,
  WalletMovement,
} from 'src/app/core/services/wallet-service';
import { LessonActivityService } from 'src/app/core/services/lesson-activity.service';
import type { LessonActivity } from 'src/app/core/models/lesson-activity.model';

export interface ProfileActivityRow {
  sortKey: string;
  at: string;
  label: string;
  rightBadge: string;
  source: 'wallet' | 'lesson';
  lessonRole?: 'tutor' | 'student';
}

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonModal,
    IonToolbar,
    IonIcon,
  ],
})
export class ProfilePage implements OnInit {
  private auth = inject(AuthService);
  private walletService = inject(WalletService);
  private lessonActivityService = inject(LessonActivityService);

  userName = '';
  userEmail = '';
  userRole = '';
  mainSubject = '';
  level = 1;
  nextLevel = 2;
  goatCoins = 0;
  lessonsAsTutor = 0;
  lessonsAsStudent = 0;
  statTutorLessons = 0;
  statStudentLessons = 0;
  avatarUrl = '';
  avatarFailed = false;
  memberSinceLabel = '';

  activities: ProfileActivityRow[] = [];
  activitiesLoading = true;

  historyOpen = false;

  constructor(private router: Router) {}

  ngOnInit() {
    this.loadProfile();
  }

  get recentActivities(): ProfileActivityRow[] {
    return this.activities.slice(0, 5);
  }

  get olderActivities(): ProfileActivityRow[] {
    return this.activities.slice(5);
  }

  get allActivitiesSorted(): ProfileActivityRow[] {
    return this.activities;
  }

  get walletActivityCount(): number {
    return this.activities.filter((activity) => activity.source === 'wallet')
      .length;
  }

  get lessonActivityCount(): number {
    return this.activities.filter((activity) => activity.source === 'lesson')
      .length;
  }

  get initials(): string {
    const n = this.userName.trim();
    if (!n) return '?';
    const parts = n.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  }

  onAvatarError() {
    this.avatarFailed = true;
  }

  activityTitle(a: ProfileActivityRow): string {
    return a.label;
  }

  formatActivityDate(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('it-IT', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  openHistoryModal() {
    this.historyOpen = true;
  }

  closeHistoryModal() {
    this.historyOpen = false;
  }

  async loadProfile() {
    try {
      const res = await this.auth.me();
      const u = res.user;

      if (!u) {
        this.router.navigateByUrl('/login', { replaceUrl: true });
        return;
      }

      this.avatarFailed = false;
      this.userName = u.name;
      this.userEmail = u.email || '';
      this.userRole = this.mapRole(u.user_role);
      this.mainSubject = u.main_subject || '—';
      this.level = u.level;
      this.nextLevel = u.level + 1;
      this.goatCoins = u.goat_coins;
      this.lessonsAsTutor = u.lessons_as_tutor;
      this.lessonsAsStudent = u.lessons_as_student;
      this.statTutorLessons = u.lessons_as_tutor;
      this.statStudentLessons = u.lessons_as_student;
      this.avatarUrl = u.avatar_url?.trim() || '';

      this.memberSinceLabel = u.created_at
        ? new Date(u.created_at).toLocaleDateString('it-IT', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : '';
    } catch (err) {
      console.error('Errore caricando il profilo:', err);
      this.router.navigateByUrl('/login', { replaceUrl: true });
      return;
    }

    await this.loadActivities();
  }

  private async loadActivities() {
    this.activitiesLoading = true;
    try {
      const [movements, lessons] = await Promise.all([
        this.walletService.getMovements().catch(() => [] as WalletMovement[]),
        this.lessonActivityService.getLessonActivities(),
      ]);
      if (lessons.length > 0) {
        this.statTutorLessons = lessons.filter(
          (l) => l.role === 'tutor',
        ).length;
        this.statStudentLessons = lessons.filter(
          (l) => l.role === 'student',
        ).length;
      }
      this.activities = this.mergeActivityRows(movements, lessons);
    } catch {
      this.activities = [];
    } finally {
      this.activitiesLoading = false;
    }
  }

  activityRowIcon(a: ProfileActivityRow): string {
    if (a.source === 'wallet') return 'wallet-outline';
    return a.lessonRole === 'tutor' ? 'school-outline' : 'book-outline';
  }

  private mergeActivityRows(
    movements: WalletMovement[],
    lessons: LessonActivity[],
  ): ProfileActivityRow[] {
    const fromWallet: ProfileActivityRow[] = movements.map((m, i) => {
      const label =
        m.label?.trim() ||
        (m.type === 'redeem'
          ? `Riscatto premio (coupon #${m.coupon_id})`
          : `Movimento #${m.coupon_id}`);
      return {
        sortKey: `w-${m.redeemed_at}-${m.coupon_id}-${i}`,
        at: m.redeemed_at,
        label,
        rightBadge: `−${m.cost} coins`,
        source: 'wallet' as const,
      };
    });

    const fromLessons: ProfileActivityRow[] = lessons.map((L, i) => {
      const titlePart = L.title?.trim() || L.subject?.trim() || 'Lezione';
      const label =
        L.role === 'tutor'
          ? `Lezione tenuta · ${titlePart}`
          : `Lezione seguita · ${titlePart}`;
      const rightBadge = L.role === 'tutor' ? 'Tutor' : 'Studente';
      return {
        sortKey: `l-${L.id}-${L.at}-${i}`,
        at: L.at,
        label,
        rightBadge,
        source: 'lesson' as const,
        lessonRole: L.role,
      };
    });

    return [...fromWallet, ...fromLessons].sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
    );
  }

  mapRole(role: string): string {
    if (!role) return 'Studente';
    if (role === 'admin') return 'Admin';
    if (role === 'both' || role === 'student/tutor') return 'Tutor & Studente';
    if (role === 'tutor') return 'Tutor';
    return 'Studente';
  }

  get levelLabel(): string {
    if (this.level >= 10) return 'Legendary GOAT';
    if (this.level >= 7) return 'Pro GOAT';
    if (this.level >= 4) return 'Rising GOAT';
    return 'New GOAT';
  }

  goToHome() {
    this.router.navigateByUrl('/home');
  }

  editProfile() {
    this.router.navigateByUrl('/profile-edit');
  }

  async doLogout() {
    try {
      await this.auth.logout();
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch (err) {
      console.error('Logout fallito', err);
    }
  }
}
