import { useFlowStore } from '@/stores/useFlowStore';
import { cn } from '@/lib/utils';

const STATUS_MAP = {
  idle: { label: '대기 중', color: 'bg-neutral-500' },
  recording: { label: '녹화 중', color: 'bg-red-500 animate-pulse' },
  playing: { label: '재생 중', color: 'bg-green-500 animate-pulse' },
  paused: { label: '일시정지', color: 'bg-yellow-500' },
} as const;

export function StatusBar() {
  const { status, steps, playbackProgress } = useFlowStore();
  const { label, color } = STATUS_MAP[status];

  return (
    <div className="flex h-7 items-center justify-between border-t border-neutral-800 bg-neutral-900/80 px-4 text-xs text-neutral-500">
      <div className="flex items-center gap-2">
        <div className={cn('h-2 w-2 rounded-full', color)} />
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-4">
        {playbackProgress && status === 'playing' && (
          <span>
            진행: {playbackProgress.currentStepIndex + 1}/{playbackProgress.totalSteps}
          </span>
        )}
        <span>스텝: {steps.length}개</span>
      </div>
    </div>
  );
}
