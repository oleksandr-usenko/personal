/**
 * Draws the haze's sample (`HazeWarmUp.astro`) the first time the pointer or the keyboard reaches a link to fantasy mode.
 * It stays for two frames: the third frame's callback takes it away before that frame is drawn.
 */
const sample = document.querySelector<HTMLTemplateElement>('#haze-warm-up')?.content.firstElementChild;
let done = false;
const warmUp = () => {
  if (done || !sample || !('onpagereveal' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  done = true;
  document.body.append(sample);
  let frames = 3;
  const next = () => {
    if (frames-- > 0) requestAnimationFrame(next);
    else sample.remove();
  };
  next();
};
for (const link of document.querySelectorAll('a[href^="/fantasy"]')) {
  link.addEventListener('pointerenter', warmUp);
  link.addEventListener('focus', warmUp);
}

// A module, like the other scripts: without it TypeScript takes these names for globals.
export {};
