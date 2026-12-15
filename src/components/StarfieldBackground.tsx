import React, { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  twinkleOffset: number;
  color: string;
}

export const StarfieldBackground: React.FC<{ density?: number; speedMultiplier?: number }> = ({
  density = 95,
  speedMultiplier = 1,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const colors = ['#ffffff', '#e0f2fe', '#fef08a', '#fbcfe8', '#bae6fd'];
    const stars: Star[] = Array.from({ length: density }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() < 0.25 ? 3 : 2,
      speed: (0.12 + Math.random() * 0.42) * speedMultiplier,
      alpha: 0.4 + Math.random() * 0.6,
      twinkleOffset: Math.random() * Math.PI * 2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const render = (time: number) => {
      ctx.fillStyle = '#070914';
      ctx.fillRect(0, 0, width, height);

      // Subtle retro radial nebula tint in center
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        20,
        width * 0.5,
        height * 0.45,
        Math.max(width, height) * 0.65
      );
      grad.addColorStop(0, 'rgba(30, 41, 90, 0.22)');
      grad.addColorStop(1, 'rgba(7, 9, 20, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      for (const star of stars) {
        star.y += star.speed;
        if (star.y > height) {
          star.y = -4;
          star.x = Math.random() * width;
        }
        const twinkle = 0.55 + 0.45 * Math.sin(time * 0.0025 + star.twinkleOffset);
        ctx.globalAlpha = star.alpha * twinkle;
        ctx.fillStyle = star.color;
        ctx.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, [density, speedMultiplier]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
      aria-hidden="true"
    />
  );
};
