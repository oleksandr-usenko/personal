import type { Page } from '@playwright/test';

/** The languages the open page names itself in, in its head's order: each `link rel="alternate"`, as it is written. */
export async function alternatesOn(page: Page): Promise<{ hreflang: string | null; href: string | null }[]> {
  return page
    .locator('link[rel~="alternate"]')
    .evaluateAll((links) =>
      links.map((link) => ({ hreflang: link.getAttribute('hreflang'), href: link.getAttribute('href') })),
    );
}
