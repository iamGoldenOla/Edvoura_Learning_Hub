'use client';

import { CheckCircle2 } from 'lucide-react';
import { EDVOURA_AVATARS, type EdvouraAvatarOption } from '@/lib/avatars';

interface AvatarPickerGridProps {
  selectedSrc: string;
  onSelect: (avatar: EdvouraAvatarOption) => void;
  title?: string;
  subtitle?: string;
}

export function AvatarPickerGrid({
  selectedSrc,
  onSelect,
  title = 'Choose Your Avatar Portrait',
  subtitle = 'This avatar represents you across your classroom desk, Pod leaderboard, and profile.',
}: AvatarPickerGridProps) {
  return (
    <div className="rounded-2xl border border-navy/15 bg-off-white/70 p-4 space-y-3">
      <div>
        <p className="text-sm font-bold text-navy">{title}</p>
        <p className="text-xs text-grey mt-0.5">{subtitle}</p>
      </div>
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
        {EDVOURA_AVATARS.map((av) => {
          const active = selectedSrc === av.src;
          return (
            <button
              key={av.id}
              type="button"
              onClick={() => onSelect(av)}
              aria-pressed={active}
              title={av.label}
              className={`group relative rounded-2xl overflow-hidden border-2 transition-all cursor-pointer bg-white ${
                active
                  ? 'border-yellow ring-2 ring-navy shadow-md scale-[1.03]'
                  : 'border-grey-light hover:border-navy/50'
              }`}
            >
              <div className="aspect-square w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={av.src}
                  alt={av.label}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform"
                />
              </div>
              {active && (
                <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-navy text-yellow flex items-center justify-center shadow">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
              )}
              <div className="px-1 py-1 text-[9px] font-bold text-navy truncate text-center bg-white">
                {av.label.split(' ')[0]}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
