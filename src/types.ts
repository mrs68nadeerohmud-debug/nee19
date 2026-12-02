export interface Member {
  st_id: string;
  prefix: string;
  name: string;
  lname: string;
  dob: string; // 8 digits DDMMYYYY used as password
  email: string;
  course: string;
}

export interface AssessmentScores {
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  q5: number;
  q6: number;
  q7: number;
}

export interface AssessmentLog extends AssessmentScores {
  log_id: string;
  st_id: string;
  date_time: string;
  total_score: number;
  result_text: string;
}

export type SeverityLevel = 'normal' | 'mild' | 'moderate' | 'severe';

export interface InterpretationResult {
  level: SeverityLevel;
  title: string;
  shortLabel: string;
  rangeLabel: string;
  emoji: string;
  adviceTitle: string;
  advice: string[];
  actionNote: string;
  colorHex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

export interface SheetSchemaInfo {
  spreadsheetTitle: string;
  memberSheetTitle: string | null;
  assessmentSheetTitle: string | null;
  allSheetTitles: string[];
}

export type AppView = 'assessment' | 'history' | 'dashboard' | 'profile';
