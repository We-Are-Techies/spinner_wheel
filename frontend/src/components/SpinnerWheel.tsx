import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const SPIN_DURATION_MS = 4000;

interface SpinnerWheelProps {
  size?: number;
  colors: string[];
  segmentLabels?: string[];
  winnerIndex?: number | null;
  spinKey?: number;
  selectedIndices?: number[];
  onToggleSelect?: (index: number) => void;
  disabled?: boolean;
}

export const SpinnerWheel: React.FC<SpinnerWheelProps> = ({
  size = 320,
  colors,
  segmentLabels,
  winnerIndex = null,
  spinKey = 0,
  selectedIndices = [],
  onToggleSelect,
  disabled = false,
}) => {
  if (colors.length === 0) {
    return (
      <div
        className="flex aspect-square w-full max-w-[320px] items-center justify-center rounded-full border border-white/10 bg-gray-900 p-6 text-center text-sm text-gray-500"
        style={{ maxWidth: `${size}px` }}
      >
        No segments configured
      </div>
    );
  }

  const segmentAngle = 360 / colors.length;
  const targetRotation =
    winnerIndex === null
      ? 0
      : spinKey * 360 +
        ((360 - (winnerIndex * segmentAngle + segmentAngle / 2)) % 360);

  const handleSectionClick = (index: number) => {
    if (disabled) return;
    onToggleSelect?.(index);
  };

  const renderSegments = () => {
    return colors.map((color, i) => {
      const startAngle = i * segmentAngle;
      const isSelected = selectedIndices.includes(i);
      const isWinner = winnerIndex === i;

      const labelAngle = ((startAngle + segmentAngle / 2 - 90) * Math.PI) / 180;
      const labelRadius = 45;
      const labelX = 50 + labelRadius * Math.cos(labelAngle);
      const labelY = 50 + labelRadius * Math.sin(labelAngle);

      const checkRadius = 68;
      const checkX = 50 + checkRadius * Math.cos(labelAngle);
      const checkY = 50 + checkRadius * Math.sin(labelAngle);

      return (
        <div
          key={i}
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label={
            segmentLabels?.[i]
              ? `Toggle ${segmentLabels[i]} segment`
              : `Toggle segment ${i + 1}`
          }
          aria-pressed={isSelected}
          aria-disabled={disabled}
          onClick={() => handleSectionClick(i)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleSectionClick(i);
            }
          }}
          className={cn(
            'absolute inset-0 origin-center transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80',
            disabled ? 'cursor-not-allowed' : 'cursor-pointer',
            isSelected && 'z-10 scale-[1.02]',
            isWinner && 'z-20',
          )}
          style={{
            clipPath: `polygon(50% 50%, ${50 + 50 * Math.cos(((startAngle - 90) * Math.PI) / 180)}% ${50 + 50 * Math.sin(((startAngle - 90) * Math.PI) / 180)}%, ${50 + 50 * Math.cos(((startAngle + segmentAngle - 90) * Math.PI) / 180)}% ${50 + 50 * Math.sin(((startAngle + segmentAngle - 90) * Math.PI) / 180)}%)`,
            backgroundColor: color,
            filter:
              isSelected || isWinner
                ? 'brightness(1.15) saturate(1.15)'
                : 'brightness(1)',
            boxShadow:
              isSelected || isWinner
                ? 'inset 0 0 40px rgba(255,255,255,0.28)'
                : 'none',
          }}
        >
          <div
            className="absolute text-white font-black pointer-events-none text-sm drop-shadow-md"
            style={{
              left: `${labelX}%`,
              top: `${labelY}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {i + 1}
          </div>

          <AnimatePresence>
            {isSelected && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                className="absolute pointer-events-none z-30"
                style={{
                  left: `${checkX}%`,
                  top: `${checkY}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <div className="w-6 h-6 rounded-full bg-white shadow-[0_0_15px_rgba(0,0,0,0.3)] flex items-center justify-center border-2 border-green-500">
                  <svg
                    className="w-3.5 h-3.5 text-green-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={4}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    });
  };

  return (
    <div className="group relative flex w-full flex-col items-center gap-6">
      <div
        className="relative w-full max-w-[320px]"
        style={{ maxWidth: `${size}px` }}
      >
        <AnimatePresence>
          {winnerIndex !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1.1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="absolute inset-0 rounded-full bg-yellow-400/30 blur-3xl"
              style={{ backgroundColor: `${colors[winnerIndex] ?? '#ffffff'}44` }}
            />
          )}
        </AnimatePresence>

        <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-30 w-8 h-8">
          <div className="w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-t-[25px] border-t-white drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)] relative">
            <div className="absolute -top-[27px] left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-primary" />
          </div>
        </div>

        <motion.div
          animate={{ rotate: targetRotation }}
          transition={{
            duration: winnerIndex === null ? 0.6 : SPIN_DURATION_MS / 1000,
            ease: [0.15, 0, 0.15, 1],
          }}
          className={cn(
            'relative aspect-square w-full overflow-hidden rounded-full border-[10px] border-white/10 bg-gray-900 shadow-[0_0_80px_rgba(0,0,0,0.4)]',
            disabled && 'opacity-80 grayscale-[0.2]',
          )}
        >
          {renderSegments()}
          <div className="absolute inset-0 rounded-full border-[1px] border-white/20 pointer-events-none" />
          <div className="absolute inset-[15%] rounded-full border-[1px] border-white/10 pointer-events-none" />
        </motion.div>

        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
          <div className="relative flex h-[30%] max-h-24 min-h-16 w-[30%] max-w-24 min-w-16 items-center justify-center overflow-hidden rounded-full border-4 border-white/10 bg-gray-900 shadow-[0_0_30px_rgba(0,0,0,0.8)]">
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
            <div className="relative text-base font-black italic tracking-widest text-white sm:text-xl">
              LUCKY
            </div>
          </div>
        </div>
      </div>

      {selectedIndices.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 backdrop-blur-md"
        >
          <div className="text-xs font-medium text-gray-400 uppercase tracking-widest">
            Selected
          </div>
          <div className="flex gap-1">
            {selectedIndices.map((idx) => (
              <div
                key={idx}
                className="w-4 h-4 rounded-full shadow-[0_0_6px_rgba(0,0,0,0.5)] border border-white/30"
                style={{ backgroundColor: colors[idx] }}
              />
            ))}
          </div>
          <div className="text-sm font-bold text-white">
            {selectedIndices.length} color{selectedIndices.length > 1 ? 's' : ''}
          </div>
        </motion.div>
      )}
    </div>
  );
};
