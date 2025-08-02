

export enum UserRole {
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  companyId?: string; // Admin creates/selects this for admin, or assigned via invite for member
  assignedTrainingIds?: string[]; // For members
}

export interface Company {
  id:string;
  name: string;
  adminId: string; // ID of the first admin who created/selected this company
}

export interface UploadedFile {
  id: string;
  name:string;
  content: string; // Plain text content or base64 data URL
  mimeType: string; // IANA MIME type of the file
  uploadedAt: string;
  adminId: string;
}

export interface TrainingModule {
  id: string;
  name: string;
  fileId: string; // ID of the UploadedFile
  adminPrompt: string; // Prompt defining AI persona/scenario
  evaluationCriteria?: string; // Optional: Criteria for evaluating trainee performance
  agentInitiatesConversation?: boolean; // New: If true, AI starts the conversation
  initialSentimentLevel?: number; // Optional: Starting sentiment level (0-5), defaults to Amiable (0)
  showSentimentBar?: boolean; // Optional: If true, shows sentiment bar during training
  adminId: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai' | 'system'; // Added 'system' for evaluation messages
  text: string; // For user messages and system messages (like errors, evaluations)
  timestamp: number;
  aiEmotion?: string; // For AI "messages", to store the emotion for potential re-display or logging
}

export interface AIStreamingResponsePayload {
  emotion: string;
  speech: string;
  sentimentShiftDirection?: 'positive' | 'negative' | 'neutral'; // AI's assessment of user input
  isExasperatedEnd?: boolean; // True if AI is ending call due to exasperation
  isSatisfactoryEnd?: boolean; // True if AI is ending call because user met objectives
  // thought_process_for_emotion?: string; // Optional, for debugging/advanced
}

export interface AIEvaluationMetrics {
  politenessRating: number; // e.g., 1-5
  politenessJustification: string;
  understandingRating: number; // e.g., 1-5
  understandingJustification: string;
  aiWouldHaveConsideredSatisfactoryEnd: boolean; // If user ended session, would AI have ended it positively soon?
  overallSummary: string; // General qualitative feedback
}

export interface FeedbackScores {
  successfulTermination: number;
  politeness: number;
  sentimentStability: number;
  understanding: number;
  totalScore: number;
}

export interface TrainingAttempt {
  id: string;
  userId: string;
  moduleId: string;
  timestamp: string; // ISO string for when the attempt was completed
  messages: ChatMessage[]; // Full chat log for this attempt
  evaluationMetrics: AIEvaluationMetrics; // Detailed AI feedback
  feedbackScores: FeedbackScores; // Calculated scores
}