/**
 * The character header's calls to action (site spec §7.1, §8). Each is a plain link to the Guild invite panel, so it
 * works without this script. With it, a call also checks its topic in the form, moves focus to the name field and
 * replays the panel's arrival highlight, which fantasy.css plays only when motion is welcome. It runs after the form's
 * own script, so `data-enhanced` on the panel says both have taken over.
 */

export function enhanceInviteCalls(panel: HTMLElement, calls: Iterable<HTMLAnchorElement>): void {
  const form = panel.querySelector<HTMLFormElement>('form');
  if (!form) return;

  for (const call of calls) {
    call.addEventListener('click', (event) => {
      // A click that opens the link elsewhere (a new tab or window) leaves this page's form alone.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const topic = call.dataset.inviteTopic;
      for (const radio of form.querySelectorAll<HTMLInputElement>('input[name="topic"]')) {
        if (radio.value === topic) radio.checked = true;
      }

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
if (panel) enhanceInviteCalls(panel, document.querySelectorAll<HTMLAnchorElement>('a[data-invite-topic]'));
