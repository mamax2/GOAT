export interface LessonActivity {
  id: number;
  role: 'tutor' | 'student';
  at: string;
  title?: string | null;
  subject?: string | null;
}
