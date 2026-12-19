import React from 'react';

export interface TuRutaACasaLogoProps {
  variant?: 'horizontal' | 'icon' | 'dark';
  className?: string;
}

export const TuRutaACasaLogo: React.FC<TuRutaACasaLogoProps> = ({
  variant = 'horizontal',
  className = 'h-10 w-auto',
}) => {
  const src =
    variant === 'icon'
      ? '/tu-ruta-a-casa-icon.svg'
      : variant === 'dark'
        ? '/tu-ruta-a-casa-dark.svg'
        : '/tu-ruta-a-casa-horizontal.svg';

  return (
    <img
      src={src}
      alt="Tu Ruta a Casa"
      className={className}
    />
  );
};
