import { useEffect } from 'react';
import { Titlebar } from './components/Titlebar';
import { Toolbar } from './components/Toolbar';
import { StepList } from './components/StepList';
import { ScriptPanel } from './components/ScriptPanel';
import { StatusBar } from './components/StatusBar';
import { useFlowStore } from './stores/useFlowStore';
import type { FlowStep, PlaybackProgress } from './types';

export function App() {
  const { addStep, setPlaybackProgress, setStatus } = useFlowStore();

  useEffect(() => {
    // Listen for recorded steps from main process
    const unsubStep = window.webtorize.onRecordedStep((step) => {
      addStep(step as FlowStep);
    });

    // Listen for playback progress
    const unsubProgress = window.webtorize.onPlaybackProgress((progress) => {
      const p = progress as PlaybackProgress;
      setPlaybackProgress(p);
      if (p.status === 'completed' || p.status === 'error') {
        setStatus('idle');
        setTimeout(() => setPlaybackProgress(null), 2000);
      }
    });

    return () => {
      unsubStep();
      unsubProgress();
    };
  }, [addStep, setPlaybackProgress, setStatus]);

  return (
    <div className="flex h-screen flex-col bg-neutral-950 text-neutral-100">
      <Titlebar />

      <div className="flex flex-1 overflow-hidden">
        {/* Main content area */}
        <div className="flex flex-1 flex-col">
          <Toolbar />
          <StepList />
        </div>

        {/* Side panel - saved scripts */}
        <div className="w-64 border-l border-neutral-800 overflow-y-auto">
          <ScriptPanel />
        </div>
      </div>

      <StatusBar />
    </div>
  );
}
