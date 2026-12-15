import { DEFAULT_LETTER_CONFIG, LetterConfig } from '../config/letterConfig';

export type SpriteKey =
  | 'puspinCat'
  | 'puspinCalico'
  | 'puspinOrange'
  | 'puspinBlackWhite'
  | 'cockatielBird'
  | 'parrotBlue'
  | 'parrotGreen'
  | 'nanaMain'
  | 'nanaAlt';

interface ProcessedSprite {
  dataUrl: string;
  canvas: HTMLCanvasElement;
}

const spriteCache = new Map<string, ProcessedSprite>();
const inflightCache = new Map<string, Promise<ProcessedSprite | null>>();

/**
 * Samples the corner background color and flood-fills matching outer backdrop pixels
 * to transparency so white-bg Nana, pink-bg Nana, and dark-navy Puspin/Parrot/Cockatiel
 * stickers all render cleanly without square borders.
 */
export function loadCutoutSprite(url: string): Promise<ProcessedSprite | null> {
  if (!url) return Promise.resolve(null);
  const existing = spriteCache.get(url);
  if (existing) return Promise.resolve(existing);

  const pending = inflightCache.get(url);
  if (pending) return pending;

  const promise = new Promise<ProcessedSprite | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const imgData = ctx.getImageData(0, 0, size, size);
        const data = imgData.data;

        // Sample top-left corner as backdrop reference
        const bgR = data[0];
        const bgG = data[1];
        const bgB = data[2];
        const isDarkBackdrop = bgR < 55 && bgG < 55 && bgB < 75;
        const isWhiteBackdrop = bgR > 225 && bgG > 225 && bgB > 225;
        const threshold = isDarkBackdrop ? 52 : isWhiteBackdrop ? 42 : 76;

        const isBackdrop = (idx: number) => {
          const dr = data[idx] - bgR;
          const dg = data[idx + 1] - bgG;
          const db = data[idx + 2] - bgB;
          const dist = Math.sqrt(dr * dr + dg * dg + db * db);
          return dist < threshold;
        };

        const visited = new Uint8Array(size * size);
        const queue = new Int32Array(size * size);
        let head = 0;
        let tail = 0;

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= size || y < 0 || y >= size) return;
          const pos = y * size + x;
          if (visited[pos]) return;
          const idx = pos * 4;
          if (!isBackdrop(idx)) return;
          visited[pos] = 1;
          queue[tail++] = pos;
        };

        for (let x = 0; x < size; x++) {
          enqueue(x, 0);
          enqueue(x, size - 1);
        }
        for (let y = 0; y < size; y++) {
          enqueue(0, y);
          enqueue(size - 1, y);
        }

        while (head < tail) {
          const pos = queue[head++];
          const idx = pos * 4;
          data[idx + 3] = 0;

          const x = pos % size;
          const y = (pos - x) / size;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        // Soft 1px fringe cleanup
        for (let y = 1; y < size - 1; y++) {
          for (let x = 1; x < size - 1; x++) {
            const pos = y * size + x;
            if (visited[pos]) continue;
            const idx = pos * 4;
            const touchesCleared =
              visited[pos - 1] || visited[pos + 1] || visited[pos - size] || visited[pos + size];
            if (touchesCleared) {
              const dr = data[idx] - bgR;
              const dg = data[idx + 1] - bgG;
              const db = data[idx + 2] - bgB;
              if (Math.sqrt(dr * dr + dg * dg + db * db) < threshold * 1.35) {
                data[idx + 3] = 0;
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const processed: ProcessedSprite = {
          dataUrl: canvas.toDataURL('image/png'),
          canvas,
        };
        spriteCache.set(url, processed);
        resolve(processed);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });

  inflightCache.set(url, promise);
  return promise;
}

export function preloadAllSprites(cfg: LetterConfig = DEFAULT_LETTER_CONFIG) {
  Object.values(cfg.sprites).forEach((url) => {
    if (url) void loadCutoutSprite(url);
  });
}
