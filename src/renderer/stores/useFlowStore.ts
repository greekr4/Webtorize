import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { FlowStep, FlowScript, RecorderStatus, PlaybackProgress } from '../types';

interface FlowState {
  // Current status
  status: RecorderStatus;
  steps: FlowStep[];
  playbackProgress: PlaybackProgress | null;

  // Saved scripts
  scripts: FlowScript[];
  activeScriptId: string | null;

  // Actions
  setStatus: (status: RecorderStatus) => void;
  addStep: (step: FlowStep) => void;
  removeStep: (id: string) => void;
  moveStep: (fromIndex: number, toIndex: number) => void;
  updateStep: (id: string, updates: Partial<FlowStep>) => void;
  clearSteps: () => void;
  setPlaybackProgress: (progress: PlaybackProgress | null) => void;

  // Script management
  saveCurrentAsScript: (name: string) => void;
  loadScript: (script: FlowScript) => void;
  setScripts: (scripts: FlowScript[]) => void;
  deleteScript: (id: string) => void;
}

export const useFlowStore = create<FlowState>((set, get) => ({
  status: 'idle',
  steps: [],
  playbackProgress: null,
  scripts: [],
  activeScriptId: null,

  setStatus: (status) => set({ status }),

  addStep: (step) => set((state) => ({ steps: [...state.steps, step] })),

  removeStep: (id) =>
    set((state) => ({
      steps: state.steps.filter((s) => s.id !== id),
    })),

  moveStep: (fromIndex, toIndex) =>
    set((state) => {
      const steps = [...state.steps];
      const [moved] = steps.splice(fromIndex, 1);
      steps.splice(toIndex, 0, moved);
      return { steps };
    }),

  updateStep: (id, updates) =>
    set((state) => ({
      steps: state.steps.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    })),

  clearSteps: () => set({ steps: [], activeScriptId: null }),

  setPlaybackProgress: (progress) => set({ playbackProgress: progress }),

  saveCurrentAsScript: (name) => {
    const { steps } = get();
    const script: FlowScript = {
      id: uuidv4(),
      name,
      steps: [...steps],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    set((state) => ({
      scripts: [...state.scripts, script],
      activeScriptId: script.id,
    }));
    window.webtorize.saveScript(script);
  },

  loadScript: (script) =>
    set({
      steps: [...script.steps],
      activeScriptId: script.id,
    }),

  setScripts: (scripts) => set({ scripts }),

  deleteScript: (id) => {
    set((state) => ({
      scripts: state.scripts.filter((s) => s.id !== id),
      activeScriptId: state.activeScriptId === id ? null : state.activeScriptId,
    }));
    window.webtorize.deleteScript(id);
  },
}));
