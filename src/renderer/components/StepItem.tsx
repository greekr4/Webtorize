import {
  MousePointerClick,
  Type,
  Globe,
  ListChecks,
  Keyboard,
  Camera,
  Clock,
  ArrowDown,
  ChevronDown,
  Trash2,
  GripVertical,
  Square,
  SquareCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FlowStep, ActionType } from '@/types';

const ACTION_ICONS: Record<ActionType, typeof Globe> = {
  navigate: Globe,
  click: MousePointerClick,
  fill: Type,
  select: ListChecks,
  check: SquareCheck,
  uncheck: Square,
  press: Keyboard,
  screenshot: Camera,
  wait: Clock,
  scroll: ArrowDown,
};

const ACTION_COLORS: Record<ActionType, string> = {
  navigate: 'text-blue-400 bg-blue-400/10',
  click: 'text-orange-400 bg-orange-400/10',
  fill: 'text-green-400 bg-green-400/10',
  select: 'text-purple-400 bg-purple-400/10',
  check: 'text-teal-400 bg-teal-400/10',
  uncheck: 'text-neutral-400 bg-neutral-400/10',
  press: 'text-yellow-400 bg-yellow-400/10',
  screenshot: 'text-pink-400 bg-pink-400/10',
  wait: 'text-neutral-400 bg-neutral-400/10',
  scroll: 'text-cyan-400 bg-cyan-400/10',
};

const ACTION_LABELS: Record<ActionType, string> = {
  navigate: '이동',
  click: '클릭',
  fill: '입력',
  select: '선택',
  check: '체크',
  uncheck: '체크해제',
  press: '키입력',
  screenshot: '스크린샷',
  wait: '대기',
  scroll: '스크롤',
};

interface StepItemProps {
  step: FlowStep;
  index: number;
  isActive: boolean;
  onDelete: (id: string) => void;
}

export function StepItem({ step, index, isActive, onDelete }: StepItemProps) {
  const Icon = ACTION_ICONS[step.type];
  const colorClass = ACTION_COLORS[step.type];

  return (
    <div
      className={cn(
        'group flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-all',
        isActive
          ? 'border-blue-500/50 bg-blue-500/10'
          : 'border-neutral-800 bg-neutral-900/50 hover:border-neutral-700 hover:bg-neutral-900',
      )}
    >
      {/* Drag handle */}
      <div className="cursor-grab text-neutral-600 opacity-0 group-hover:opacity-100">
        <GripVertical className="h-4 w-4" />
      </div>

      {/* Step number */}
      <span className="min-w-[1.5rem] text-center text-xs font-mono text-neutral-500">
        {index + 1}
      </span>

      {/* Icon */}
      <div className={cn('flex h-7 w-7 items-center justify-center rounded-md', colorClass)}>
        <Icon className="h-3.5 w-3.5" />
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col gap-0.5 overflow-hidden">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-neutral-400">
            {ACTION_LABELS[step.type]}
          </span>
        </div>
        <span className="truncate text-sm text-neutral-200">{step.description}</span>
        {step.selector && (
          <span className="truncate font-mono text-xs text-neutral-500">{step.selector}</span>
        )}
      </div>

      {/* Delete */}
      <button
        onClick={() => onDelete(step.id)}
        className="rounded-md p-1.5 text-neutral-600 opacity-0 transition-all hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
