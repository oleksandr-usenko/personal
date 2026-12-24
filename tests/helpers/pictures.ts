import type { Locator } from '@playwright/test';

/** Whether a request asks for one of the sheet's painted icons: the dev server names the source file in the address. */
export const isIcon = (url: URL | string): boolean => decodeURIComponent(String(url)).includes('/fantasy/icons/');

/** How many of these images have loaded. */
export const loadedCount = (images: Locator): Promise<number> =>
  images.evaluateAll((all) => all.filter((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0).length);

/**
 * How each of these pictures is asked for and how it sits: its attributes, the widths its `srcset` offers, whether it
 * is hidden from assistive tech, and its box beside the inside of its frame's border.
 */
export const pictureFacts = (images: Locator) =>
  images.evaluateAll((all) =>
    all.map((el) => {
      const img = el as HTMLImageElement;
      const frame = img.parentElement!;
      const outer = frame.getBoundingClientRect();
      const box = img.getBoundingClientRect();
      const round = (n: number) => Math.round(n * 100) / 100;
      return {
        alt: img.getAttribute('alt'),
        hidden: img.closest('[aria-hidden="true"]') !== null,
        loading: img.getAttribute('loading'),
        priority: img.getAttribute('fetchpriority'),
        decoding: img.getAttribute('decoding'),
        widths: [...img.srcset.matchAll(/ (\d+)w/g)].map(([, width]) => Number(width)),
        box: [box.left, box.top, box.width, box.height].map(round),
        inside: [outer.left + frame.clientLeft, outer.top + frame.clientTop, frame.clientWidth, frame.clientHeight].map(round),
        clipped: getComputedStyle(frame).overflow === 'hidden',
      };
    }),
  );
