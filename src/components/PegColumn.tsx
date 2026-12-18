import type { RingColor } from '../types/game';
import { COLUMN_CAPACITY, RING_COLORS, isColumnUniformFull } from '../utils/gameLogic';
import { SpoolRing } from './SpoolRing';

interface PegColumnProps {
  index: number;
  rings: RingColor[];
  isSelected: boolean;
  canDropHere: boolean;
  previewColor: RingColor | null;
  isErrorShake: boolean;
  lastMovedTarget: number | null;
  disabled: boolean;
  onSelect: (index: number) => void;
}

export function PegColumn({
  index,
  rings,
  isSelected,
  canDropHere,
  previewColor,
  isErrorShake,
  lastMovedTarget,
  disabled,
  onSelect,
}: PegColumnProps) {
  const completedColor = isColumnUniformFull(rings);
  const completedMeta = completedColor ? RING_COLORS[completedColor] : null;

  const liftedRing = isSelected && rings.length > 0 ? rings[rings.length - 1] : null;
  const stackedRings = isSelected && rings.length > 0 ? rings.slice(0, -1) : rings;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(index)}
      aria-label={`Rod ${index + 1}, ${rings.length} of ${COLUMN_CAPACITY} rings${
        completedMeta ? `, sorted ${completedMeta.label}` : ''
      }`}
      className={[
        'group relative flex flex-col items-center justify-end w-full max-w-24 h-56 sm:h-64 rounded-sm',
        'transition-colors duration-100 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary',
        disabled ? 'cursor-default' : 'cursor-pointer',
        canDropHere ? 'hover:bg-dark-surface-container/60' : '',
        isErrorShake ? 'animate-[shake_280ms_ease-in-out]' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Floating lifted ring above the rod when selected */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[88%] max-w-20 h-9 flex items-center justify-center pointer-events-none z-30">
        {liftedRing && (
          <div className="w-full transition-transform duration-150 ease-ring-lift animate-[hoverBob_900ms_ease-in-out_infinite]">
            <SpoolRing color={liftedRing} isSelected />
          </div>
        )}
      </div>

      {/* Vertical metallic rod shaft */}
      <div className="rod-shaft absolute bottom-0 w-2.5 sm:w-3 h-48 sm:h-56 rounded-t-full pointer-events-none z-0" />

      {/* Ghost drop preview when hovering a valid target */}
      <div className="relative z-10 flex flex-col-reverse items-center w-[88%] max-w-20 pb-0.5 gap-0.5">
        {stackedRings.map((ringColor, ringIdx) => {
          const isTopRing = !isSelected && ringIdx === stackedRings.length - 1;
          const isJustDropped =
            lastMovedTarget === index && ringIdx === stackedRings.length - 1;
          return (
            <div key={`${index}-${ringIdx}-${ringColor}`} className="w-full">
              <SpoolRing
                color={ringColor}
                isTop={isTopRing}
                isJustDropped={isJustDropped}
              />
            </div>
          );
        })}

        {canDropHere && previewColor && (
          <div className="w-full pointer-events-none hidden group-hover:block">
            <SpoolRing color={previewColor} isGhost />
          </div>
        )}
      </div>
    </button>
  );
}
