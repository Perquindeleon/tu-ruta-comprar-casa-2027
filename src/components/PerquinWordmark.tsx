import React from 'react';

export interface PerquinWordmarkProps {
  className?: string;
  compact?: boolean;
}

/**
 * Minimalist editorial PERQUIN wordmark (Cormorant Garamond, uppercase, #071B33).
 * No handwritten signature, monogram, or extra symbols.
 */
export const PerquinWordmark: React.FC<PerquinWordmarkProps> = ({
  className = '',
  compact = false,
}) => {
  return (
    <span
      className={`font-perquin-brand inline-block uppercase font-semibold text-[#071B33] select-none leading-none ${
        compact
          ? 'text-[19px] sm:text-[24px] tracking-[0.18em] sm:tracking-[0.24em]'
          : 'text-[22px] sm:text-[26px] tracking-[0.24em]'
      } ${className}`}
    >
      PERQUIN
    </span>
  );
};
