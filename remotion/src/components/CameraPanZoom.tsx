import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

interface CameraPanZoomProps {
  children: React.ReactNode;
  fromScale?: number;
  toScale?: number;
  fromX?: number;
  toX?: number;
  fromY?: number;
  toY?: number;
  delayFrames?: number;
}

export const CameraPanZoom: React.FC<CameraPanZoomProps> = ({
  children,
  fromScale = 1,
  toScale = 1.08,
  fromX = 0,
  toX = 0,
  fromY = 0,
  toY = 0,
  delayFrames = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const progress = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: { damping: 24, stiffness: 80, mass: 0.9 },
    durationInFrames: Math.max(15, durationInFrames - delayFrames),
  });

  const scale = interpolate(progress, [0, 1], [fromScale, toScale]);
  const tx = interpolate(progress, [0, 1], [fromX, toX]);
  const ty = interpolate(progress, [0, 1], [fromY, toY]);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
        transformOrigin: 'center center',
      }}
    >
      {children}
    </div>
  );
};
