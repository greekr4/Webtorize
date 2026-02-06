import { cn } from '@/lib/utils';

interface TitlebarProps {
  className?: string;
}

export function Titlebar({ className }: TitlebarProps) {
  return (
    <div
      className={cn(
        'drag-region flex h-10 items-center border-b border-neutral-800 bg-neutral-950 px-4',
        className,
      )}
    >
      {/* macOS traffic lights spacing */}
      <div className="w-16" />
      <div className="flex flex-1 items-center justify-center">
        <span className="text-sm font-medium text-neutral-400">Webtorize</span>
      </div>
      <div className="w-16" />
    </div>
  );
}
