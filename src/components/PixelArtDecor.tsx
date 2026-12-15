import React from 'react';
import { ChapterId } from '../config/letterConfig';

export const PixelRocket: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 16 16" className={`pixelated ${className}`} aria-hidden="true">
    <rect x="7" y="1" width="2" height="2" fill="#ef4444" />
    <rect x="6" y="3" width="4" height="2" fill="#ef4444" />
    <rect x="5" y="5" width="6" height="6" fill="#f8fafc" />
    <rect x="6" y="5" width="2" height="6" fill="#e2e8f0" />
    <rect x="7" y="6" width="2" height="2" fill="#38bdf8" />
    <rect x="3" y="9" width="2" height="3" fill="#f97316" />
    <rect x="11" y="9" width="2" height="3" fill="#f97316" />
    <rect x="5" y="11" width="6" height="1" fill="#64748b" />
    <rect x="6" y="12" width="4" height="2" fill="#facc15" />
    <rect x="7" y="14" width="2" height="2" fill="#f97316" />
  </svg>
);

export const PixelPlanet: React.FC<{ className?: string }> = ({ className = 'w-20 h-20' }) => (
  <svg viewBox="0 0 24 24" className={`pixelated ${className}`} aria-hidden="true">
    <rect x="2" y="10" width="3" height="1" fill="#fde047" />
    <rect x="19" y="12" width="3" height="1" fill="#fde047" />
    <rect x="8" y="6" width="8" height="12" fill="#a855f7" />
    <rect x="6" y="8" width="12" height="8" fill="#a855f7" />
    <rect x="7" y="7" width="10" height="10" fill="#c084fc" />
    <rect x="8" y="8" width="4" height="3" fill="#e9d5ff" />
    <rect x="7" y="13" width="10" height="2" fill="#7e22ce" />
    <rect x="1" y="11" width="4" height="1" fill="#facc15" />
    <rect x="4" y="12" width="6" height="1" fill="#fef08a" />
    <rect x="10" y="13" width="6" height="1" fill="#fef08a" />
    <rect x="16" y="12" width="6" height="1" fill="#facc15" />
  </svg>
);

export const PixelHeart: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-5 h-5',
  color = '#fb7185',
}) => (
  <svg viewBox="0 0 11 10" className={`pixelated ${className}`} aria-hidden="true">
    <rect x="1" y="1" width="3" height="1" fill={color} />
    <rect x="7" y="1" width="3" height="1" fill={color} />
    <rect x="0" y="2" width="5" height="2" fill={color} />
    <rect x="6" y="2" width="5" height="2" fill={color} />
    <rect x="0" y="4" width="11" height="2" fill={color} />
    <rect x="1" y="6" width="9" height="1" fill={color} />
    <rect x="2" y="7" width="7" height="1" fill={color} />
    <rect x="4" y="8" width="3" height="1" fill={color} />
    <rect x="5" y="9" width="1" height="1" fill={color} />
    <rect x="2" y="2" width="1" height="1" fill="#ffe4e6" />
  </svg>
);

export const PixelEnvelope: React.FC<{ className?: string; sealed?: boolean }> = ({
  className = 'w-10 h-8',
  sealed = true,
}) => (
  <svg viewBox="0 0 16 12" className={`pixelated ${className}`} aria-hidden="true">
    <rect x="1" y="1" width="14" height="10" fill="#fef3c7" />
    <rect x="0" y="1" width="1" height="10" fill="#b45309" />
    <rect x="15" y="1" width="1" height="10" fill="#b45309" />
    <rect x="1" y="0" width="14" height="1" fill="#b45309" />
    <rect x="1" y="11" width="14" height="1" fill="#b45309" />
    <rect x="2" y="2" width="2" height="1" fill="#f59e0b" />
    <rect x="12" y="2" width="2" height="1" fill="#f59e0b" />
    <rect x="4" y="3" width="2" height="1" fill="#f59e0b" />
    <rect x="10" y="3" width="2" height="1" fill="#f59e0b" />
    <rect x="6" y="4" width="4" height="1" fill="#f59e0b" />
    {sealed && (
      <>
        <rect x="7" y="4" width="2" height="2" fill="#e11d48" />
        <rect x="6" y="4" width="1" height="1" fill="#e11d48" />
        <rect x="9" y="4" width="1" height="1" fill="#e11d48" />
      </>
    )}
  </svg>
);

export const ChapterCoverArt: React.FC<{ chapterId: ChapterId }> = ({ chapterId }) => {
  if (chapterId === 1) {
    return (
      <svg viewBox="0 0 120 90" className="w-full h-full pixelated" aria-hidden="true">
        <rect width="120" height="90" fill="#090d1f" />
        <rect x="14" y="12" width="2" height="2" fill="#ffffff" />
        <rect x="96" y="18" width="2" height="2" fill="#fde047" />
        <rect x="34" y="28" width="2" height="2" fill="#93c5fd" />
        <rect x="24" y="16" width="14" height="12" fill="#64748b" />
        <rect x="26" y="14" width="10" height="16" fill="#64748b" />
        <rect x="74" y="14" width="16" height="14" fill="#94a3b8" />
        <rect x="59" y="32" width="3" height="10" fill="#fb923c" />
        <rect x="60" y="30" width="1" height="14" fill="#fef08a" />
        <rect x="58" y="56" width="4" height="16" fill="#f8fafc" />
        <rect x="54" y="62" width="12" height="8" fill="#e2e8f0" />
        <rect x="48" y="66" width="24" height="4" fill="#cbd5e1" />
        <rect x="59" y="59" width="2" height="4" fill="#38bdf8" />
        <rect x="58" y="72" width="4" height="4" fill="#fb923c" />
      </svg>
    );
  }

  if (chapterId === 2) {
    return (
      <svg viewBox="0 0 120 90" className="w-full h-full pixelated" aria-hidden="true">
        <rect width="120" height="90" fill="#1e1b2e" />
        <rect x="8" y="8" width="104" height="74" fill="#27233a" stroke="#475569" strokeWidth="2" />
        <rect x="24" y="26" width="4" height="4" fill="#fb923c" />
        <rect x="92" y="26" width="4" height="4" fill="#fb923c" />
        <rect x="46" y="26" width="28" height="28" fill="#fef3c7" />
        <rect x="44" y="32" width="32" height="18" fill="#d6b68a" />
        <rect x="48" y="30" width="24" height="14" fill="#fffbeb" />
        <rect x="51" y="34" width="4" height="5" fill="#0f172a" />
        <rect x="65" y="34" width="4" height="5" fill="#0f172a" />
        <rect x="57" y="37" width="6" height="4" fill="#f97316" />
        <rect x="50" y="45" width="7" height="5" fill="#22c55e" />
        <rect x="63" y="45" width="7" height="5" fill="#22c55e" />
        <rect x="57" y="46" width="6" height="3" fill="#15803d" />
      </svg>
    );
  }

  if (chapterId === 3) {
    return (
      <svg viewBox="0 0 120 90" className="w-full h-full pixelated" aria-hidden="true">
        <rect width="120" height="90" fill="#8bac0f" />
        <rect x="10" y="10" width="28" height="22" fill="#306230" />
        <rect x="82" y="10" width="28" height="22" fill="#306230" />
        <rect x="8" y="54" width="104" height="28" fill="#e0f8d0" stroke="#0f380f" strokeWidth="3" />
        <rect x="16" y="62" width="52" height="4" fill="#0f380f" />
        <rect x="16" y="70" width="38" height="4" fill="#306230" />
        <rect x="54" y="24" width="12" height="6" fill="#ef4444" />
        <rect x="54" y="30" width="12" height="6" fill="#f8fafc" />
        <rect x="58" y="28" width="4" height="4" fill="#0f172a" />
      </svg>
    );
  }

  if (chapterId === 4) {
    // Princess Peach Mario World & Pipe Cover
    return (
      <svg viewBox="0 0 120 90" className="w-full h-full pixelated" aria-hidden="true">
        <rect width="120" height="90" fill="#2563eb" />
        <rect y="70" width="120" height="20" fill="#92400e" />
        <rect y="66" width="120" height="4" fill="#22c55e" />
        {/* Question block */}
        <rect x="26" y="32" width="16" height="16" fill="#facc15" stroke="#78350f" strokeWidth="2" />
        {/* Warp Pipe */}
        <rect x="84" y="46" width="20" height="20" fill="#16a34a" />
        <rect x="81" y="42" width="26" height="6" fill="#22c55e" />
        {/* Princess Peach */}
        <rect x="54" y="36" width="8" height="4" fill="#facc15" />
        <rect x="52" y="40" width="12" height="10" fill="#fde047" />
        <rect x="52" y="50" width="12" height="16" fill="#f472b6" />
        <rect x="54" y="42" width="8" height="8" fill="#fed7aa" />
      </svg>
    );
  }

  if (chapterId === 5) {
    return (
      <svg viewBox="0 0 120 90" className="w-full h-full pixelated" aria-hidden="true">
        <rect width="120" height="90" fill="#0b1120" />
        <rect x="34" y="8" width="52" height="74" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <rect x="50" y="16" width="18" height="6" fill="#a855f7" />
        <rect x="56" y="22" width="6" height="6" fill="#a855f7" />
        <rect x="36" y="60" width="12" height="10" fill="#f43f5e" />
        <rect x="48" y="60" width="12" height="10" fill="#fb923c" />
        <rect x="60" y="60" width="12" height="10" fill="#facc15" />
        <rect x="72" y="60" width="12" height="10" fill="#22c55e" />
        <rect x="36" y="70" width="16" height="10" fill="#38bdf8" />
        <rect x="52" y="70" width="16" height="10" fill="#ec4899" />
        <rect x="68" y="70" width="16" height="10" fill="#a855f7" />
      </svg>
    );
  }

  // Game 6: Real Soul Knight Dungeon Cover
  return (
    <svg viewBox="0 0 120 90" className="w-full h-full pixelated" aria-hidden="true">
      <rect width="120" height="90" fill="#181825" />
      <rect x="10" y="10" width="100" height="70" fill="#232336" stroke="#475569" strokeWidth="3" />
      {/* Glowing Blue Dungeon Portal */}
      <rect x="80" y="24" width="18" height="24" fill="#0284c7" />
      <rect x="83" y="27" width="12" height="18" fill="#38bdf8" />
      <rect x="86" y="30" width="6" height="12" fill="#e0f2fe" />
      {/* Treasure Chest */}
      <rect x="22" y="50" width="18" height="14" fill="#b45309" />
      <rect x="22" y="48" width="18" height="5" fill="#facc15" />
      {/* Knight with visor & sword */}
      <rect x="50" y="42" width="14" height="16" fill="#94a3b8" />
      <rect x="52" y="36" width="10" height="8" fill="#cbd5e1" />
      <rect x="54" y="39" width="6" height="2" fill="#0f172a" />
      <rect x="64" y="38" width="4" height="14" fill="#38bdf8" />
    </svg>
  );
};
