export interface VarDecision {
  decision_type: string;
  verdict: string;
  confidence: number;
  details: {
    offside_players?: number[];
    offside_line_x?: number;
    second_last_defender_x?: number;
    ball_position?: { x: number; y: number };
    contact_events?: any[];
    crossing_frame?: number;
    crossing_side?: string;
    reason?: string;
    [key: string]: any;
  };
  measurements: {
    player_measurements?: { player_id: number; margin_cm: number; offside: boolean }[];
    margin_cm?: number;
    [key: string]: any;
  };
  laws_applied: string[];
  key_frame?: number;
}

export interface VarAnalysisSummary {
  total_frames_analyzed: number;
  players_tracked: number;
  ball_trajectory_points: number;
  key_moment_frame?: number;
  video_duration: number;
}

export interface VarScene3D {
  pitch: { width: number; height: number; texture: string };
  players: Array<{
    id: number;
    x: number;
    y: number;
    z: number;
    team: string;
    color: string;
  }>;
  ball?: { x: number; y: number; z: number };
  markers: Array<{ type: string; x?: number; color: string; label: string }>;
  camera: { default_position: number[]; look_at: number[] };
}

export interface VarAnalysisResult {
  job_id: string;
  decision: VarDecision;
  annotated_video_url: string;
  original_video_url: string;
  scene_3d: VarScene3D;
  analysis_summary: VarAnalysisSummary;
}

export interface VarAnalysis {
  id?: number;
  jobId: string;
  userId?: number;
  decisionType: string;
  verdict?: string;
  confidence?: number;
  lawsApplied?: string;
  detailsJson?: string;
  annotatedVideoUrl?: string;
  originalVideoUrl?: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progressPercent: number;
  videoDurationSeconds?: number;
  playersTracked?: number;
  framesAnalyzed?: number;
  errorMessage?: string;
  createdAt?: string;
  completedAt?: string;
  // client-side enriched
  result?: VarAnalysisResult;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  audioUrl?: string;
  toolCalls?: any[];
}

export interface VarStatusResponse {
  job_id: string;
  status: string;
  stage: string;
  progress: number;
  created_at?: string;
  updated_at?: string;
  error?: string;
}

export type DecisionType = 'auto' | 'offside' | 'foul' | 'goal' | 'handball';

export const VERDICT_COLORS: Record<string, string> = {
  OFFSIDE: '#ef4444',
  ONSIDE: '#22c55e',
  GOAL: '#22c55e',
  NO_GOAL: '#ef4444',
  FOUL: '#ef4444',
  NO_FOUL: '#22c55e',
  RED_CARD_FOUL: '#7f1d1d',
  BORDERLINE_FOUL: '#f59e0b',
  HANDBALL: '#ef4444',
  ACCIDENTAL_HANDBALL: '#f59e0b',
  NO_HANDBALL: '#22c55e',
  INCONCLUSIVE: '#6b7280'
};

export const VERDICT_ICONS: Record<string, string> = {
  OFFSIDE: '🚩',
  ONSIDE: '✅',
  GOAL: '⚽',
  NO_GOAL: '❌',
  FOUL: '🟨',
  NO_FOUL: '✅',
  RED_CARD_FOUL: '🟥',
  BORDERLINE_FOUL: '⚠️',
  HANDBALL: '🤚',
  NO_HANDBALL: '✅',
  INCONCLUSIVE: '❓'
};
