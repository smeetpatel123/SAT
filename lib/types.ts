export type ConceptStatus = 'not_started' | 'in_progress' | 'mastered';

export interface Concept {
  id: string;
  name: string;
}

export interface Section {
  id: string;
  name: string;
  emoji: string;
  subject: 'math' | 'reading';
  concepts: Concept[];
}

export interface ConceptProgress {
  concept_id: string;
  section_id: string;
  status: ConceptStatus;
  mastery_percentage: number;
  questions_attempted: number;
  questions_correct: number;
  last_session_at: string | null;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  subscription_status: 'trial' | 'active' | 'inactive' | 'canceled';
  trial_ends_at: string;
  stripe_customer_id: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}
