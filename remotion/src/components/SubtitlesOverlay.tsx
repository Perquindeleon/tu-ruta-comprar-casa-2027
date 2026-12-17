import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

export interface SubtitleCue {
  startFrame: number;
  endFrame: number;
  text: string;
}

interface SubtitlesOverlayProps {
  cues: SubtitleCue[];
}

export const SubtitlesOverlay: React.FC<SubtitlesOverlayProps> = ({ cues }) => {
  const frame = useCurrentFrame();
  const active = cues.find((c) => frame >= c.startFrame && frame <= c.endFrame);
  if (!active) return null;

  const fadeIn = interpolate(frame, [active.startFrame, active.startFrame + 6], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(frame, [active.endFrame - 6, active.endFrame], [1, 0], {
    extrapolateLeft: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 150,
        left: 56,
        right: 56,
        display: 'flex',
        justifyContent: 'center',
        opacity: Math.min(fadeIn, fadeOut),
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(12, 35, 57, 0.92)',
          color: '#FAFBF8',
          border: '2px solid #F4AB24',
          borderRadius: 20,
          padding: '20px 28px',
          fontSize: 36,
          lineHeight: 1.35,
          fontWeight: 800,
          textAlign: 'center',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.35)',
        }}
      >
        {active.text}
      </div>
    </div>
  );
};
