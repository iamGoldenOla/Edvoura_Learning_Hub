import React from 'react';

interface EdvouraWordmarkProps {
  className?: string;
  edvouraClassName?: string;
  subClassName?: string;
  accentClassName?: string;
  gapClassName?: string;
  hubWordGapClassName?: string;
}

const LEARNING_CHARS = ['L', 'E', 'A', 'R', 'N', 'I', 'N', 'G'] as const;
const HUB_CHARS = ['H', 'U', 'B', '.'] as const;

export function EdvouraWordmark({
  className = '',
  edvouraClassName = 'text-white',
  subClassName = 'text-white text-xs',
  accentClassName = 'text-yellow',
  gapClassName = 'mt-1',
  hubWordGapClassName = 'w-2 sm:w-2.5',
}: EdvouraWordmarkProps) {
  return (
    <span className={`inline-flex w-fit max-w-full flex-col items-stretch ${className}`}>
      <span className={`font-logo block whitespace-nowrap uppercase leading-none ${edvouraClassName}`}>
        EDVOURA
      </span>
      <span
        aria-label="LEARNING HUB."
        className={`font-logo flex w-full items-center justify-between uppercase leading-none ${gapClassName} ${subClassName}`}
      >
        {LEARNING_CHARS.map((ch, idx) => (
          <span key={`l-${idx}`} aria-hidden="true">
            {ch}
          </span>
        ))}
        <span aria-hidden="true" className={`shrink-0 ${hubWordGapClassName}`} />
        {HUB_CHARS.map((ch, idx) => (
          <span key={`h-${idx}`} aria-hidden="true" className={accentClassName}>
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}
