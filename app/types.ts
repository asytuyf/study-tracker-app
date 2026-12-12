export interface Deliverable {
  id: string;
  name: string;
  completed: boolean;
  dueDate?: string;
  category?: "implementation" | "scientific"; // For projects
}

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export interface WeeklyPlanTask {
  id: string;
  text: string;
  done: boolean;
  courseIds?: string[]; // Multiple courses allowed
  weekDate: string;     // ISO Monday of the week
  
  description?: string;
  deadline?: string;
  subtasks?: Subtask[];
  taskType?: "weekly" | "deadline";
}

export interface Milestone {
  id: string;
  name: string;
  date: string;
  chapters: number;
  completed: boolean;
}

export interface ChapterNote {
  id: string;
  chapterNumber: number;
  title: string;
  content: string; // Markdown with LaTeX ($...$ and $$...$$)
  lastUpdated: string;
}

export interface WeeklyLog {
  id: string;
  date: string; // ISO date of the Monday of that week
  hours: number;
}

export interface ChapterSchedule {
  week: number;
  chapters: number[];
}

export interface Course {
  id: string;
  name: string;
  examDate: string;
  // Exam sitting shown in the exam calendar — your own time & room, which can differ from the official timetable
  examStartTime?: string; // "HH:MM"
  examEndTime?: string;   // "HH:MM"
  examRoom?: string;
  // Official exam modalities (grading, allowed material, must-dos), one per line
  examRules?: string;
  // Exam tips & tricks, one per line
  examTips?: string;
  totalChapters: number;
  completedChapters: number;
  completedChaptersList?: number[];
  completedExercises?: number;
  completedExercisesList?: number[];
  
  hasExercises?: boolean;
  exerciseMode?: "numbers" | "list";
  customExerciseNames?: string[];
  totalExercises?: number;
  attendedChaptersList?: number[];
  attendedExercisesList?: number[];
  color: string;
  unitName?: string;

  // Study item type
  itemType: "course" | "project";

  // Course type (legacy/compatibility)
  courseType: "current" | "self-study";

  // Weekly hourly goal for projects
  weeklyHourGoal?: number;

  // Logs for hourly work
  weeklyLogs?: WeeklyLog[];

  // Detailed schedule
  chapterSchedule?: ChapterSchedule[];

  // Start date
  startDate?: string;

  // The actual current chapter the class is on (overrides weeksSinceStart)
  currentClassChapter?: number;
  currentClassExercise?: number;

  // Midterm milestones
  midterms?: Milestone[];

  // Deliverables (Problem sets, assignments)
  deliverables?: Deliverable[];

  // Description
  description?: string;

  // NEW: Notes per chapter
  notes?: ChapterNote[];

  // NEW: PDF links (Google Cloud Storage or any URL)
  pdfLinks?: {
    id: string;
    name: string; // e.g., "Chapter 1 Slides", "Exercise Sheet 1"
    url: string;
    type: "slides" | "exercises" | "solutions" | "other";
  }[];

  // NotebookLM link for AI-powered study chat
  notebookLMLink?: string;

  // Notion page link for notes and resources
  notionLink?: string;

  // Moodle link for course platform
  moodleLink?: string;

  // Language courses (run outside Moodle) can link a shared drive with books & exercises
  isLanguageCourse?: boolean;
  driveLink?: string;

  // Archived courses are hidden from the dashboard, plan, and stats (data is kept)
  archived?: boolean;

  // Must-pass course (e.g. final retake attempt) — pinned first with a warning
  lastAttempt?: boolean;
}

export type CourseStatus = "ahead" | "on-track" | "behind";
