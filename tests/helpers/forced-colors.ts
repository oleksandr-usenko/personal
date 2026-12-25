import { expect, type Locator } from '@playwright/test';

/**
 * In forced colors (Windows high contrast) the browser drops a theme's own fills, so without a rule of its own the
 * current link of `nav` looks like the others. In a dark and a light palette its label stands on a fill, the others'
 * don't, every label can be read, and a focus outline would show against the page. Read off the pixels: the browser also
 * draws a plate behind text there, which no computed style tells.
 */
export async function expectCurrentLinkFilled(nav: Locator): Promise<void> {
  const page = nav.page();
  await page.evaluate(() => document.fonts.ready);
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ forcedColors: 'active', colorScheme });
    const links = await nav.getByRole('link').all();
    const marked: string[] = [];
    for (const link of links) {
      const name = `${await link.textContent()}, ${colorScheme}`;
      const { label, canvas, outline } = await link.evaluate((el) => {
        const text = document.createRange();
        text.selectNodeContents(el);
        const { x, y, width, height } = text.getBoundingClientRect();
        const probe = document.createElement('div');
        probe.style.backgroundColor = 'Canvas';
        document.body.append(probe);
        const page = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return { label: { x, y, width, height }, canvas: page, outline: getComputedStyle(el).outlineColor };
      });
      // Without animations: a link's colors take a moment to change with the palette.
      const shot = (await page.screenshot({ clip: label, animations: 'disabled' })).toString('base64');
      /** The color behind the label, its most common one, and how much of the label's box is far from it. */
      const { surface, ink } = await page.evaluate(async (png) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [image.width, image.height];
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, image.width, image.height);
        const pixels = Array.from({ length: data.length / 4 }, (_, i) => [...data.subarray(i * 4, i * 4 + 3)]);
        const counts = new Map<string, number>();
        for (const pixel of pixels) counts.set(pixel.join(', '), (counts.get(pixel.join(', ')) ?? 0) + 1);
        const [common] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
        const from = common.split(', ').map(Number);
        const far = pixels.filter((pixel) => pixel.some((level, channel) => Math.abs(level - from[channel]!) > 128));
        return { surface: `rgb(${common})`, ink: far.length / pixels.length };
      }, shot);
      expect.soft(ink, `${name}: the label can be read`).toBeGreaterThan(0.05);
      expect.soft(outline, `${name}: its focus outline`).not.toBe(canvas);
      if (surface !== canvas) marked.push(name);
    }
    const current = await nav.locator('[aria-current]').allTextContents();
    expect.soft(marked, 'the links on a fill').toEqual(current.map((name) => `${name}, ${colorScheme}`));
  }
}

/** In forced colors, where a frame's fill is dropped, `frame` keeps a line that shows against the page. */
export async function expectFrameLine(frame: Locator): Promise<void> {
  const page = frame.page();
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ forcedColors: 'active', colorScheme });
    const { line, color, canvas } = await frame.evaluate((el) => {
      const probe = document.createElement('div');
      probe.style.backgroundColor = 'Canvas';
      document.body.append(probe);
      const page = getComputedStyle(probe).backgroundColor;
      probe.remove();
      const { borderTopStyle, borderTopColor } = getComputedStyle(el);
      return { line: borderTopStyle, color: borderTopColor, canvas: page };
    });
    expect(line, `the frame's line, ${colorScheme}`).toBe('solid');
    expect(color, `the frame's line, ${colorScheme}`).not.toBe(canvas);
  }
}
