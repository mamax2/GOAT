import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonApp,
  IonRouterOutlet,
  IonSplitPane,
  IonMenu,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonFooter,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
  IonBadge,
} from '@ionic/angular/standalone';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { ChatService } from './core/services/chat-service';
import { AuthService } from './core/services/auth-service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    IonLabel,
    IonIcon,
    IonTabBar,
    IonTabButton,
    IonBadge,
    IonFooter,
    IonApp,
    IonRouterOutlet,
    RouterLink,
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  showFooter = true;
  isOnChatRoute = false;
  unreadCount = 0;

  private hiddenRoutes = ['/login', '/signup'];

  constructor(
    private router: Router,
    private chatService: ChatService,
    private authService: AuthService
  ) {
    this.authService.me().catch(() => {});
    this.chatService.totalUnread$.subscribe((n) => (this.unreadCount = n));

    const updateFromUrl = (url: string) => {
      const path = url.split('?')[0];
      const isChatRoom = path.startsWith('/chat/') && path.length > 6;
      this.isOnChatRoute = path === '/chat' || path.startsWith('/chat/');
      this.showFooter =
        !this.hiddenRoutes.includes(path) && !isChatRoom;

      if (this.isOnChatRoute) {
        this.chatService.setViewingChat(true);
      } else {
        this.chatService.setViewingChat(false);
        this.chatService.refreshUnreadCount();
      }
    };

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        updateFromUrl(event.urlAfterRedirects);
      });

    updateFromUrl(this.router.url);
  }
}
