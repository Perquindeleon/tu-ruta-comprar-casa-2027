import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { CameraPanZoom } from '../components/CameraPanZoom';
import { HighlightCallout } from '../components/HighlightCallout';
import { SubtitlesOverlay, type SubtitleCue } from '../components/SubtitlesOverlay';

export interface ExplainerScene {
  id: string;
  title: string;
  captureFile: string;
  durationFrames: number;
  highlight?: {
    x: number;
    y: number;
    width: number;
    height: number;
    label?: string;
    variant?: 'field' | 'button';
  };
}

export interface TuRuta55ExplainerProps {
  headline: string;
  voiceoverFile?: string;
  scenes: ExplainerScene[];
  subtitles: SubtitleCue[];
}

export const TuRuta55Explainer: React.FC<TuRuta55ExplainerProps> = ({
  headline,
  voiceoverFile,
  scenes,
  subtitles,
}) => {
  const frame = useCurrentFrame();

  let cursor = 0;
  const timeline = scenes.map((scene) => {
    const start = cursor;
    cursor += scene.durationFrames;
    return { scene, start };
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#FAFBF8',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
      }}
    >
      {voiceoverFile ? <Audio src={staticFile(voiceoverFile)} /> : null}

      {/* Top Brand Header Bar */}
      <div
        style={{
          height: 170,
          backgroundColor: '#0C2339',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 44px',
          borderBottom: '6px solid #F4AB24',
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <Img
            src={staticFile('ruta55-logo.png')}
            style={{ height: 74, width: 'auto', backgroundColor: '#FAFBF8', borderRadius: 12, padding: 6 }}
          />
        </div>
        <div
          style={{
            color: '#F4AB24',
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: '0.02em',
          }}
        >
          @perquindeleon
        </div>
      </div>

      {/* Main Headline Banner */}
      <div
        style={{
          padding: '28px 48px 18px',
          backgroundColor: '#E8F4F1',
          borderBottom: '2px solid rgba(0, 106, 100, 0.2)',
        }}
      >
        <div style={{ fontSize: 38, fontWeight: 900, color: '#0C2339', lineHeight: 1.2 }}>
          {headline}
        </div>
      </div>

      {/* Animated Screen Captures Stage */}
      <div style={{ position: 'relative', flex: 1, overflow: 'hidden', padding: '24px 44px 190px' }}>
        {timeline.map(({ scene, start }) => (
          <Sequence key={scene.id} from={start} durationInFrames={scene.durationFrames}>
            <SceneFrame scene={scene} />
          </Sequence>
        ))}
      </div>

      {/* Synced Subtitles */}
      <SubtitlesOverlay cues={subtitles} />

      {/* Persistent Bottom Identity Strip */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 110,
          backgroundColor: '#0C2339',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 48px',
          color: '#FAFBF8',
          fontSize: 26,
          fontWeight: 700,
        }}
      >
        <span>Tu Ruta 55+ · Gratis y sin registro</span>
        <span style={{ color: '#F4AB24', fontWeight: 800 }}>@perquindeleon</span>
      </div>
    </AbsoluteFill>
  );
};

const SceneFrame: React.FC<{ scene: ExplainerScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 32,
        overflow: 'hidden',
        border: '4px solid rgba(12, 35, 57, 0.16)',
        boxShadow: '0 22px 50px rgba(12, 35, 57, 0.2)',
        backgroundColor: '#FFFFFF',
        position: 'relative',
        opacity: fade,
      }}
    >
      <CameraPanZoom fromScale={1} toScale={1.06} fromY={0} toY={-20}>
        <Img
          src={staticFile(`captures/${scene.captureFile}`)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
        />
      </CameraPanZoom>
      {scene.highlight && (
        <HighlightCallout
          x={scene.highlight.x}
          y={scene.highlight.y}
          width={scene.highlight.width}
          height={scene.highlight.height}
          label={scene.highlight.label}
          variant={scene.highlight.variant}
        />
      )}
    </div>
  );
};
