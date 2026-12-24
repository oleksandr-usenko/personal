import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import type { IconId } from '../../data/fantasy-icons';
import type { Picture } from './sheet';

// The sheet's pictures as the page's image pipeline makes them. Pages call this and hand the island the results: it gets
// an address and a `srcset`, never an import of `astro:assets` or a file.

type Files = Record<string, { default: ImageMetadata }>;

const ICON_FILES = import.meta.glob<{ default: ImageMetadata }>('../../assets/fantasy/icons/*.webp', { eager: true });
const PET_FILES = import.meta.glob<{ default: ImageMetadata }>('../../assets/fantasy/pets/*', { eager: true });

/** The files keyed by their name, extension included. */
const byName = (files: Files): Record<string, ImageMetadata> =>
  Object.fromEntries(Object.entries(files).map(([path, file]) => [path.slice(path.lastIndexOf('/') + 1), file.default]));

/** A square picture shown `size` pixels wide, with a file for each of these pixel densities. */
async function square(src: ImageMetadata, size: number, densities: number[]): Promise<Picture> {
  const image = await getImage({ src, widths: densities.map((density) => density * size), width: size, height: size });
  return { src: image.src, srcset: image.srcSet.attribute };
}

/** These icons' pictures for a frame whose inside is `size` pixels wide, at one, two and three times that. */
export async function iconPictures<Id extends IconId>(ids: readonly Id[], size: number): Promise<Record<Id, Picture>> {
  const files = byName(ICON_FILES);
  const pictures = await Promise.all(
    ids.map(async (id) => {
      const file = files[`${id}.webp`];
      if (file === undefined) throw new Error(`The icon "${id}" has no file in src/assets/fantasy/icons/`);
      return [id, await square(file, size, [1, 2, 3])] as const;
    }),
  );
  return Object.fromEntries(pictures) as Record<Id, Picture>;
}

/** The pets' portraits for their ring, keyed by file name as the data names them. */
export async function petPortraits(): Promise<Record<string, Picture>> {
  const portraits = await Promise.all(
    Object.entries(byName(PET_FILES)).map(async ([name, file]) => [name, await square(file, 64, [1, 2])] as const),
  );
  return Object.fromEntries(portraits);
}
