import React, { useEffect, useState } from 'react';
import { DEFAULT_LETTER_CONFIG, LetterConfig } from '../config/letterConfig';
import { loadCutoutSprite, SpriteKey } from '../utils/sprites';

interface CutoutSpriteProps {
  sprite: SpriteKey;
  config?: LetterConfig;
  alt: string;
  className?: string;
  onClick?: () => void;
}

export const CutoutSprite: React.FC<CutoutSpriteProps> = ({
  sprite,
  config = DEFAULT_LETTER_CONFIG,
  alt,
  className = 'w-20 h-20',
  onClick,
}) => {
  const url = config.sprites[sprite];
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    loadCutoutSprite(url).then((res) => {
      if (!active) return;
      if (res) {
        setSrc(res.dataUrl);
      } else {
        setFailed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [url]);

  if (failed || !url) {
    return (
      <div
        onClick={onClick}
        className={`flex items-center justify-center rounded-xl bg-slate-800/80 border border-slate-600/60 text-xs font-pixel text-amber-300 ${className}`}
        role="img"
        aria-label={alt}
      >
        {sprite === 'cockatielBird' || sprite.startsWith('parrot')
          ? 'BIRD'
          : sprite.startsWith('nana')
            ? 'NANA'
            : 'CAT'}
      </div>
    );
  }

  return (
    <img
      src={src || url}
      alt={alt}
      referrerPolicy="no-referrer"
      onClick={onClick}
      onError={() => setFailed(true)}
      className={`object-contain select-none transition-transform duration-150 ${
        src ? '' : 'rounded-full opacity-90'
      } ${className}`}
      draggable={false}
    />
  );
};
