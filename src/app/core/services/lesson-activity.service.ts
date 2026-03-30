import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { LessonActivity } from '../models/lesson-activity.model';

@Injectable({ providedIn: 'root' })
export class LessonActivityService {
  private base = 'http://localhost:8888/goat/api';

  constructor(private http: HttpClient) {}

  async getLessonActivities(): Promise<LessonActivity[]> {
    try {
      const res = await firstValueFrom(
        this.http.get<{ activities?: LessonActivity[] }>(
          `${this.base}/lesson_activities.php`,
          { withCredentials: true },
        ),
      );
      return Array.isArray(res?.activities) ? res.activities : [];
    } catch {
      return [];
    }
  }
}
