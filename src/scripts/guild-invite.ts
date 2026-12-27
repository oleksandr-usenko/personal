/**
 * The character header's call to action (site spec §7.1, §8). It is a plain link to the Guild invite panel, so it works
 * without this script. With it, the call also moves focus to the name field and replays the panel's arrival highlight,
 * which fantasy.css plays only when motion is welcome. It never changes the topic, which is the visitor's to pick.
 * `data-enhanced` on the panel says that this script has taken over, and nothing about the form's own: that one is a file
 * by itself, which can fail alone, and marks the form.
 */

export function enhanceInviteCalls(panel: HTMLElement, calls: Iterable<HTMLAnchorElement>): void {
  const form = panel.querySelector<HTMLFormElement>('form');
  if (!form) return;

  for (const call of calls) {
    call.addEventListener('click', (event) => {
      // A click that opens the link elsewhere (a new tab or window) leaves this page's form alone.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      // Removing the attribute and setting it again in one go is no change at all: the reflow between them restarts
      // the animation.
      panel.removeAttribute('data-arrived');
      void panel.offsetWidth;
      panel.setAttribute('data-arrived', '');

      // The link jumps to the panel once this listener returns, and that jump may take focus with it; the name field
      // takes focus after it.
      setTimeout(() => form.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true }));
    });
  }
  panel.dataset.enhanced = '';
}

const panel = document.querySelector<HTMLElement>('#guild-invite');
if (panel) enhanceInviteCalls(panel, document.querySelectorAll<HTMLAnchorElement>('a[href="#guild-invite"]'));
