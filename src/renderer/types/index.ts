export type ActionType =
  | 'navigate'
  | 'click'
  | 'fill'
  | 'select'
  | 'check'
  | 'uncheck'
  | 'press'
  | 'screenshot'
  | 'wait'
  | 'scroll';

export interface FlowStep {
  id: string;
  type: ActionType;
  selector?: string;
  value?: string;
  url?: string;
  key?: string;
  description: string;
  timestamp: number;
  screenshotPath?: string;
}

export interface FlowScript {
  id: string;
  name: string;
  steps: FlowStep[];
  createdAt: number;
  updatedAt: number;
}

export type RecorderStatus = 'idle' | 'recording' | 'playing' | 'paused';

export interface PlaybackProgress {
  currentStepIndex: number;
  totalSteps: number;
  status: 'running' | 'paused' | 'completed' | 'error';
  error?: string;
}
