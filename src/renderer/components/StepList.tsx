import { useFlowStore } from '@/stores/useFlowStore';
import { StepItem } from './StepItem';
import { ListChecks } from 'lucide-react';

export function StepList() {
  const { steps, removeStep, playbackProgress, status } = useFlowStore();

  if (steps.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-neutral-500">
        <ListChecks className="h-12 w-12 text-neutral-700" />
        <div className="text-center">
          <p className="text-sm font-medium">아직 스텝이 없습니다</p>
          <p className="mt-1 text-xs text-neutral-600">
            URL을 입력하고 녹화를 시작하거나,
            <br />
            저장된 스크립트를 불러오세요
          </p>
        </div>
      </div>
    );
  }

  const activeIndex = playbackProgress?.currentStepIndex ?? -1;

  return (
    <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-neutral-500">
          {steps.length}개 스텝
        </span>
        {status === 'playing' && playbackProgress && (
          <span className="text-xs text-blue-400">
            {playbackProgress.currentStepIndex + 1} / {playbackProgress.totalSteps} 실행 중
          </span>
        )}
      </div>
      {steps.map((step, i) => (
        <StepItem
          key={step.id}
          step={step}
          index={i}
          isActive={i === activeIndex}
          onDelete={removeStep}
        />
      ))}
    </div>
  );
}
