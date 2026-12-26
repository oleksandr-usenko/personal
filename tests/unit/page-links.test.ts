import { describe, expect, it } from 'vitest';
import { hreflangsOf, siteLinksOf } from '../../scripts/page-links';

const PAGE = `<!doctype html>
<html lang="es">
  <head>
    <link rel="canonical" href="https://oleksandr-usenko.com/es">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="alternate" hreflang="en" href="https://oleksandr-usenko.com/">
    <link href='https://oleksandr-usenko.com/es' hreflang='es' rel='alternate'>
    <link rel="alternate" hreflang="x-default" href="https://oleksandr-usenko.com/">
    <script>const link = '<a href="/from-a-script">';</script>
  </head>
  <body>
    <!-- <a href="/from-a-comment">not a link</a> -->
    <nav class="bar" aria-label="Bar">
      <a class="back" href="/es#contact">Escríbeme</a>
      <nav class="lang-switch wide" aria-label="Idioma">
        <a href="/" hreflang="en">EN</a>
        <a href="/es" hreflang="es" aria-current="true">ES</a>
      </nav>
      <a href="/es/cv?a=1&amp;b=2&#38;c=3">CV</a>
    </nav>
    <nav class='mode-switch'><a href='/es'>Formal</a><a href="/fantasy">Fantasy</a></nav>
    <a data-href="/not-this" href="https://oleksandr-usenko.com/cv">oleksandr-usenko.com/cv</a>
    <a href="https://oleksandr-usenko.com">oleksandr-usenko.com</a>
    <a href="https://example.com">Another site</a>
    <a href="//example.com/cv">Another site, by the page's own protocol</a>
    <a href="https://oleksandr-usenko.com.example.com/">Another site, with a name that starts as this one's</a>
    <a href="mailto:someone@example.com">someone@example.com</a>
    <a href="#main">This page</a>
    <a>No link</a>
  </body>
</html>`;

describe('siteLinksOf', () => {
  it("reads each link to the site, by path or by the site's address, with the switch it stands in", () => {
    expect(siteLinksOf(PAGE)).toEqual([
      { href: '/es#contact' },
      { href: '/', nav: 'lang-switch' },
      { href: '/es', nav: 'lang-switch' },
      { href: '/es/cv?a=1&b=2&c=3' },
      { href: '/es', nav: 'mode-switch' },
      { href: '/fantasy', nav: 'mode-switch' },
      { href: 'https://oleksandr-usenko.com/cv' },
      { href: 'https://oleksandr-usenko.com' },
    ]);
  });

  it('finds none on a page without one', () => {
    expect(siteLinksOf('<p>No links</p>')).toEqual([]);
  });
});

describe('hreflangsOf', () => {
  it("reads the languages a page's head names, and no link of its body", () => {
    expect(hreflangsOf(PAGE)).toEqual([
      { hreflang: 'en', href: 'https://oleksandr-usenko.com/' },
      { hreflang: 'es', href: 'https://oleksandr-usenko.com/es' },
      { hreflang: 'x-default', href: 'https://oleksandr-usenko.com/' },
    ]);
  });

  it('finds none on a page that exists in one language', () => {
    expect(hreflangsOf('<link rel="canonical" href="https://oleksandr-usenko.com/404">')).toEqual([]);
  });
});
