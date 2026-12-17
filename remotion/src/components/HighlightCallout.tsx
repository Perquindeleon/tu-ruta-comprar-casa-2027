import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

interface HighlightCalloutProps {
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
  startFrame?: number;
  variant?: 'field' | 'button';
}

export const HighlightCallout: React.FC<HighlightCalloutProps> = ({
  x,
  y,
  width,
  height,
  label,
  startFrame = 15,
  variant = 'button',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame) return null;

  const pop = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 14, stiffness: 140 },
  });

  const pulse = Math.sin((frame - startFrame) * 0.16) * 0.03 + 1;
  const scale = interpolate(pop, [0, 1], [0.88, 1]) * (variant === 'button' ? pulse : 1);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        borderRadius: variant === 'button' ? 18 : 12,
        border: '5px solid #F4AB24',
        boxShadow: '0 0 0 6px rgba(244, 171, 36, 0.28), 0 12px 32px rgba(12, 35, 57, 0.35)',
        transform: `scale(${scale})`,
        opacity: pop,
        pointerEvents: 'none',
      }}
    >
      {label && (
        <div
          style={{
            position: 'absolute',
            top: -46,
            left: 0,
            backgroundColor: '#0C2339',
            color: '#F4AB24',
            padding: '8px 16px',
            borderRadius: 10,
            fontSize: 22,
            fontWeight: 800,
            whiteSpace: 'nowrap',
            boxShadow: '0 6px 16px rgba(12, 35, 57, 0.3)',
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};
