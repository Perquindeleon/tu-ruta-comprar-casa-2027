import React from 'react';
import { Composition } from 'remotion';
import {
  TuRuta55Explainer,
  type TuRuta55ExplainerProps,
} from './compositions/TuRuta55Explainer';

const defaultProps: TuRuta55ExplainerProps = {
  headline: 'Descubre ayudas reales para mayores de 55 años',
  scenes: [
    // Escenas confirmadas contra el lote editorial de 9 programas (Florida + PR)
    {
      id: 'inicio',
      title: 'Portada gratuita Tu Ruta 55+',
      captureFile: 'mobile-01-inicio.png',
      durationFrames: 120,
      highlight: { x: 80, y: 420, width: 820, height: 96, label: '100% Gratis · Sin registro', variant: 'button' },
    },
    // NOTA EDITORIAL: La escena intermedia de Electricidad (LIHEAP), Medicamentos (LIS),
    // Reparaciones (RD504) y Vivienda (HCV) NO se finaliza aún hasta confirmar sus fichas
    // o ajustar el guion promocional al lote inicial de 9 programas.
    {
      id: 'florida-65',
      title: 'Selección de Florida y edad 65 años',
      captureFile: 'mobile-03-florida-65.png',
      durationFrames: 110,
      highlight: { x: 60, y: 260, width: 860, height: 120, label: 'Florida · 65 años', variant: 'field' },
    },
    {
      id: 'resultados-fl-65',
      title: 'Resultados reales (9 programas en FL)',
      captureFile: 'mobile-04-resultados-fl-65.png',
      durationFrames: 120,
    },
    {
      id: 'ficha-snap-fl',
      title: 'Ficha SNAP Florida (30 puntos)',
      captureFile: 'mobile-07-ficha-snap-fl.png',
      durationFrames: 110,
    },
    {
      id: 'guardar-mi-ruta',
      title: 'Guardar en Mi Ruta',
      captureFile: 'mobile-11-mi-ruta.png',
      durationFrames: 100,
    },
    {
      id: 'lectura-voz-alta',
      title: 'Lectura en voz alta',
      captureFile: 'mobile-08-lectura-voz-alta.png',
      durationFrames: 90,
    },
    {
      id: 'compartir-pdf',
      title: 'Descargar PDF y Compartir',
      captureFile: 'mobile-09-compartir-pdf.png',
      durationFrames: 100,
    },
  ],
  subtitles: [
    { startFrame: 0, endFrame: 115, text: 'Acabo de diseñar Tu Ruta 55+, una página completamente gratuita.' },
    { startFrame: 120, endFrame: 225, text: 'Simplemente seleccionas dónde vives, colocas tu edad...' },
    { startFrame: 230, endFrame: 345, text: '...y la página te muestra las opciones que podrías explorar.' },
    { startFrame: 350, endFrame: 455, text: 'Consulta requisitos claros y documentos oficiales.' },
    { startFrame: 460, endFrame: 555, text: 'También puedes guardar los programas en Mi Ruta,' },
    { startFrame: 560, endFrame: 645, text: 'escuchar la información,' },
    { startFrame: 650, endFrame: 745, text: 'descargarla y hasta compartirla con tu familia.' },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="TuRuta55Explainer"
      component={TuRuta55Explainer}
      durationInFrames={750}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={defaultProps}
    />
  );
};
