import { useState } from 'react';
import {
  Circle,
  Square,
  Play,
  Pause,
  Save,
  Trash2,
  Plus,
} from 'lucide-react';
import { useFlowStore } from '@/stores/useFlowStore';
import { cn } from '@/lib/utils';
import type { RecorderStatus, FlowStep, PlaybackProgress } from '@/types';

export function Toolbar() {
  const { status, setStatus, steps, clearSteps, addStep, saveCurrentAsScript, setPlaybackProgress } =
    useFlowStore();
  const [urlInput, setUrlInput] = useState('https://');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [scriptName, setScriptName] = useState('');

  const handleStartRecording = async () => {
    if (!urlInput || urlInput === 'https://') return;
    setStatus('recording');
    try {
      await window.webtorize.startRecording(urlInput);
    } catch (err) {
      console.error('Recording failed:', err);
      setStatus('idle');
    }
  };

  const handleStopRecording = async () => {
    setStatus('idle');
    await window.webtorize.stopRecording();
  };

  const handleStartPlayback = async () => {
    if (steps.length === 0) return;
    setStatus('playing');
    try {
      await window.webtorize.startPlayback(steps);
    } catch (err) {
      console.error('Playback failed:', err);
    }
    setStatus('idle');
    setPlaybackProgress(null);
  };

  const handlePausePlayback = async () => {
    setStatus('paused');
    await window.webtorize.pausePlayback();
  };

  const handleResumePlayback = async () => {
    setStatus('playing');
    await window.webtorize.resumePlayback();
  };

  const handleStopPlayback = async () => {
    setStatus('idle');
    await window.webtorize.stopPlayback();
    setPlaybackProgress(null);
  };

  const handleSave = () => {
    if (steps.length === 0) return;
    setShowSaveDialog(true);
  };

  const handleSaveConfirm = () => {
    if (!scriptName.trim()) return;
    saveCurrentAsScript(scriptName.trim());
    setShowSaveDialog(false);
    setScriptName('');
  };

  const handleAddWait = () => {
    const step: FlowStep = {
      id: crypto.randomUUID(),
      type: 'wait',
      value: '1000',
      description: '대기: 1초',
      timestamp: Date.now(),
    };
    addStep(step);
  };

  const isRecording = status === 'recording';
  const isPlaying = status === 'playing';
  const isPaused = status === 'paused';
  const isIdle = status === 'idle';

  return (
    <div className="flex flex-col gap-3 border-b border-neutral-800 bg-neutral-900/50 p-4">
      {/* URL Bar */}
      <div className="flex items-center gap-2">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://example.com"
          disabled={!isIdle}
          className={cn(
            'no-drag flex-1 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 outline-none transition-colors',
            'placeholder:text-neutral-500',
            'focus:border-blue-500 focus:ring-1 focus:ring-blue-500',
            'disabled:opacity-50',
          )}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && isIdle) handleStartRecording();
          }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        {/* Record button */}
        {isIdle && (
          <button
            onClick={handleStartRecording}
            className="no-drag flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
          >
            <Circle className="h-3.5 w-3.5 fill-current" />
            녹화 시작
          </button>
        )}

        {isRecording && (
          <button
            onClick={handleStopRecording}
            className="no-drag flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white animate-pulse"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            녹화 중지
          </button>
        )}

        {/* Playback buttons */}
        {isIdle && steps.length > 0 && (
          <button
            onClick={handleStartPlayback}
            className="no-drag flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            재생
          </button>
        )}

        {isPlaying && (
          <>
            <button
              onClick={handlePausePlayback}
              className="no-drag flex items-center gap-2 rounded-lg bg-yellow-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-yellow-700"
            >
              <Pause className="h-3.5 w-3.5 fill-current" />
              일시정지
            </button>
            <button
              onClick={handleStopPlayback}
              className="no-drag flex items-center gap-2 rounded-lg bg-neutral-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-700"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              정지
            </button>
          </>
        )}

        {isPaused && (
          <>
            <button
              onClick={handleResumePlayback}
              className="no-drag flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              재개
            </button>
            <button
              onClick={handleStopPlayback}
              className="no-drag flex items-center gap-2 rounded-lg bg-neutral-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-700"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              정지
            </button>
          </>
        )}

        <div className="flex-1" />

        {/* Utility buttons */}
        {isIdle && (
          <>
            <button
              onClick={handleAddWait}
              className="no-drag flex items-center gap-1.5 rounded-lg border border-neutral-700 px-3 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800"
            >
              <Plus className="h-3.5 w-3.5" />
              대기 추가
            </button>
            <button
              onClick={handleSave}
              disabled={steps.length === 0}
              className="no-drag flex items-center gap-1.5 rounded-lg border border-neutral-700 px-3 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              저장
            </button>
            <button
              onClick={clearSteps}
              disabled={steps.length === 0}
              className="no-drag flex items-center gap-1.5 rounded-lg border border-neutral-700 px-3 py-2 text-sm text-red-400 transition-colors hover:bg-neutral-800 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              초기화
            </button>
          </>
        )}
      </div>

      {/* Save Dialog */}
      {showSaveDialog && (
        <div className="flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-950/30 p-3">
          <input
            type="text"
            value={scriptName}
            onChange={(e) => setScriptName(e.target.value)}
            placeholder="스크립트 이름을 입력하세요"
            className="no-drag flex-1 rounded-md border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-sm text-neutral-100 outline-none focus:border-blue-500"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveConfirm();
              if (e.key === 'Escape') setShowSaveDialog(false);
            }}
          />
          <button
            onClick={handleSaveConfirm}
            className="no-drag rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
          >
            저장
          </button>
          <button
            onClick={() => setShowSaveDialog(false)}
            className="no-drag rounded-md px-3 py-1.5 text-sm text-neutral-400 hover:text-neutral-200"
          >
            취소
          </button>
        </div>
      )}
    </div>
  );
}
