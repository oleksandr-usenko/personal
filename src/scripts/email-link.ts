/** Turns every obfuscated email (`<a data-user data-domain>`) under `root` into a real mailto link. */
export function activateEmailLinks(root: ParentNode = document): void {
  for (const el of root.querySelectorAll<HTMLAnchorElement>('a[data-user][data-domain]')) {
    const address = `${el.dataset.user}@${el.dataset.domain}`;
    el.href = `mailto:${address}`;
    el.textContent = address;
  }
}

activateEmailLinks();
