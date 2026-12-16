import React from 'react';

interface Ruta55LogoProps {
  className?: string;
  alt?: string;
}

/**
 * Tu Ruta 55+ official brand logo (Navy #0C2339, Gold #F4AB24).
 */
export const Ruta55Logo: React.FC<Ruta55LogoProps> = ({
  className = 'h-10 w-auto',
  alt = 'Tu Ruta 55+',
}) => (
  <img
    src="/ruta55-logo.png"
    alt={alt}
    className={`object-contain select-none ${className}`}
    decoding="async"
  />
);
