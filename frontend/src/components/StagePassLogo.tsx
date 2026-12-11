import { Ticket } from 'lucide-react';

export function StagePassLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex h-8 w-8 -rotate-12 items-center justify-center rounded-lg bg-primary-600 text-white shadow-sm">
        <Ticket className="h-4 w-4" />
      </span>
      {!compact && (
        <span className="text-xl font-extrabold tracking-tight text-primary-900 dark:text-white">
          StagePass
        </span>
      )}
    </span>
  );
}
