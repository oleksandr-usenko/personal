/** How long the mouse stays on a cover before it plays, in ms: one passing over starts nothing. */
const HOVER_DELAY = 120;
/** The rate a cover runs back at: three times as fast as it plays. */
const BACK = -3;

/**
 * Runs a scene on to its last frame, or back to its first. Its animations wait paused on the first one, in the
 * covers' own styles (site spec §10), and each run sets off from the picture on screen, so nothing ever jumps.
 */
function run(scene: HTMLElement, rate: number): void {
  const animations = scene.getAnimations({ subtree: true });
  const ends = animations.map((animation) => Number(animation.effect!.getComputedTiming().endTime));
  const last = Math.max(...ends);
  animations.forEach((animation, i) => {
    // One end for all of them, so that they go back in the order they came.
    const effect = animation.effect!;
    effect.updateTiming({ endDelay: Number(effect.getTiming().endDelay) + last - ends[i]! });
    animation.playbackRate = rate;
    // An animation told to run back from its start would set off from its end.
    if (rate > 0 || Number(animation.currentTime) > 0) animation.play();
    else animation.pause();
  });
}

/**
 * Lets the mouse and the keyboard play the cover of every tile under `root`, for as long as they are on its link, which
 * lies over the cover. Then `data-enhanced` on `root` says so.
 */
export function activateCovers(root: HTMLElement): void {
  for (const tile of root.querySelectorAll('.tile')) {
    const scene = tile.querySelector<HTMLElement>('.scene');
    const link = tile.querySelector<HTMLAnchorElement>('.tile-link');
    if (!scene || !link) continue;
    const reached = { mouse: false, keyboard: false };
    let on = false;
    const reach = (by: keyof typeof reached, is: boolean) => {
      reached[by] = is;
      if ((reached.mouse || reached.keyboard) === on) return;
      on = !on;
      run(scene, on ? 1 : BACK);
    };
    let waiting: ReturnType<typeof setTimeout> | undefined;
    const mouseIsOn = () => {
      clearTimeout(waiting);
      waiting = setTimeout(reach, HOVER_DELAY, 'mouse', true);
    };
    const focusIsOn = () => reach('keyboard', link.matches(':focus-visible'));
    link.addEventListener('pointerenter', (event) => {
      // A tap opens the link, so a touch plays nothing.
      if (event.pointerType !== 'touch') mouseIsOn();
    });
    link.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'touch') return;
      clearTimeout(waiting);
      reach('mouse', false);
    });
    link.addEventListener('focus', focusIsOn);
    link.addEventListener('blur', () => {
      // Leaving the window blurs the link too, but it stays the active element and gets its focus back on return.
      if (document.activeElement !== link) reach('keyboard', false);
    });
    // This script comes after the first paint (ADR 3), when the mouse or the keyboard can be on the link already. Where
    // there is a touch screen, `:hover` can be a finger's: a tapped link keeps it, and nothing would run the cover back.
    if (link.matches(':hover') && !matchMedia('(any-pointer: coarse)').matches) mouseIsOn();
    focusIsOn();
  }
  root.dataset.enhanced = '';
}

const portfolio = document.querySelector<HTMLElement>('#portfolio');
if (portfolio) activateCovers(portfolio);
