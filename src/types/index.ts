export type UserRole = 'teacher' | 'student';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  nip?: string | null;
  nisn?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ClassRoom {
  id: string;
  teacher_id: string;
  class_name: string;
  grade_level: 1 | 2 | 3;
  academic_year: string;
  description?: string | null;
  join_code?: string | null;
  status: 'active' | 'archived';
  created_at: string;
}

export interface Chapter {
  id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  order_number: number;
  created_at: string;
}

export interface Subchapter {
  id: string;
  chapter_id: string;
  title: string;
  order_number: number;
  created_at: string;
}

export interface LearningMaterial {
  id: string;
  class_id: string;
  teacher_id: string;
  chapter_id?: string | null;
  subchapter_id?: string | null;
  title: string;
  slug: string;
  topic: string;
  objectives: string[];
  content: { body: string };
  summary?: string | null;
  cover_image?: string | null;
  pdf_url?: string | null;
  video_url?: string | null;
  status: 'draft' | 'published' | 'archived';
  published_at?: string | null;
  created_at: string;
}

export interface Quiz {
  id: string;
  class_id: string;
  teacher_id: string;
  chapter_id?: string | null;
  subchapter_id?: string | null;
  material_id?: string | null;
  title: string;
  description?: string | null;
  duration_minutes: number;
  passing_score: number;
  max_attempts: number;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
}

export interface StudentQuizOption {
  id: string;
  option_text: string;
  option_image?: string | null;
  order_number: number;
}

export interface StudentQuizQuestion {
  id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'true_false' | 'short_answer';
  image_url?: string | null;
  points: number;
  order_number: number;
  options: StudentQuizOption[];
}

export interface Announcement {
  id: string;
  teacher_id: string;
  class_id: string;
  title: string;
  content: string;
  category?: string;
  published_at: string;
  status: 'draft' | 'published' | 'archived';
}

export interface BadgeDefinition {
  id: string;
  badge_name: string;
  description: string;
}
