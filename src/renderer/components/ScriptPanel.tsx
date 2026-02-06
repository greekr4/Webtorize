import { useEffect } from 'react';
import { useFlowStore } from '@/stores/useFlowStore';
import { FolderOpen, Play, Trash2, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ScriptPanel() {
  const { scripts, setScripts, loadScript, deleteScript, activeScriptId, status } =
    useFlowStore();

  useEffect(() => {
    window.webtorize.loadScripts().then((loaded) => {
      setScripts(loaded as any[]);
    });
  }, [setScripts]);

  if (scripts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 p-6 text-neutral-500">
        <FolderOpen className="h-8 w-8 text-neutral-700" />
        <p className="text-xs">저장된 스크립트 없음</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 p-3">
      <h3 className="mb-2 px-1 text-xs font-medium text-neutral-500">저장된 스크립트</h3>
      {scripts.map((script) => (
        <div
          key={script.id}
          className={cn(
            'group flex items-center gap-2 rounded-lg border px-3 py-2 transition-all',
            activeScriptId === script.id
              ? 'border-blue-500/30 bg-blue-500/5'
              : 'border-transparent hover:bg-neutral-800/50',
          )}
        >
          <FileText className="h-4 w-4 shrink-0 text-neutral-500" />
          <div className="flex flex-1 flex-col overflow-hidden">
            <span className="truncate text-sm text-neutral-200">{script.name}</span>
            <span className="text-xs text-neutral-500">
              {script.steps.length}개 스텝 &middot;{' '}
              {new Date(script.updatedAt).toLocaleDateString('ko-KR')}
            </span>
          </div>
          <button
            onClick={() => loadScript(script)}
            disabled={status !== 'idle'}
            className="rounded-md p-1.5 text-neutral-500 opacity-0 transition-all hover:bg-green-500/10 hover:text-green-400 group-hover:opacity-100 disabled:opacity-30"
            title="불러오기"
          >
            <Play className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => deleteScript(script.id)}
            disabled={status !== 'idle'}
            className="rounded-md p-1.5 text-neutral-500 opacity-0 transition-all hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100 disabled:opacity-30"
            title="삭제"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
