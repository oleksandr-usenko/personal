import { describe, expect, it } from 'vitest';
import { formTargetsOf, hreflangsOf, siteLinksOf } from '../../scripts/page-links';

const PAGE = `<!doctype html>
<html lang="es">
  <head>
    <link rel="canonical" href="https://oleksandr-usenko.com/es">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="alternate" hreflang="en" href="https://oleksandr-usenko.com/">
    <link href='https://oleksandr-usenko.com/es' hreflang='es' rel='nofollow
      Alternate'>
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
    <form method="post" action="/api/contact?lang=es"><a href="/es/cv">CV</a></form>
    <form action="https://example.com/search"></form>
    <form><button>Nowhere named</button></form>
  </body>
</html>`;

describe('siteLinksOf', () => {
  it("reads each link to the site, by path or by the site's address, with the switch it stands in", () => {
    expect(siteLinksOf(PAGE, '/es')).toEqual([
      { href: '/es#contact', path: '/es' },
      { href: '/', path: '/', nav: 'lang-switch' },
      { href: '/es', path: '/es', nav: 'lang-switch' },
      { href: '/es/cv?a=1&b=2&c=3', path: '/es/cv' },
      { href: '/es', path: '/es', nav: 'mode-switch' },
      { href: '/fantasy', path: '/fantasy', nav: 'mode-switch' },
      { href: 'https://oleksandr-usenko.com/cv', path: '/cv' },
      { href: 'https://oleksandr-usenko.com', path: '/' },
      { href: '/es/cv', path: '/es/cv' },
    ]);
  });

  it.each([
    ['a path', '/uk', '/es', '/uk'],
    ['a relative link', 'uk', '/es', '/uk'],
    ['a relative link with a dot', './uk', '/es', '/uk'],
    ["a relative link beside a page that isn't at the top", 'uk', '/es/cv', '/es/uk'],
    ['a relative link that goes up', '../cv', '/es/cv', '/cv'],
    ["the site's address", 'https://oleksandr-usenko.com/uk', '/es', '/uk'],
    ['the same without a protocol', '//oleksandr-usenko.com/uk', '/es', '/uk'],
    ['the same without encryption', 'http://oleksandr-usenko.com/uk', '/es', '/uk'],
    ['the same with "www."', 'https://www.oleksandr-usenko.com/uk', '/es', '/uk'],
    ['the same with both, in capitals', 'HTTP://WWW.Oleksandr-Usenko.com/uk', '/es', '/uk'],
  ])('reads %s', (_, href, page, path) => {
    expect(siteLinksOf(`<a href="${href}">A link</a>`, page)).toEqual([{ href, path }]);
  });

  it('finds none on a page without one', () => {
    expect(siteLinksOf('<p>No links</p>', '/')).toEqual([]);
  });

  it('names the page and an address no browser can read', () => {
    const page = '<a href="/cv">CV</a><a href="http://">Nowhere</a>';
    expect(() => siteLinksOf(page, '/es/cv')).toThrow('/es/cv leads to "http://", which is no address');
  });
});

describe('formTargetsOf', () => {
  it('reads where each form that names an address of the site posts to', () => {
    expect(formTargetsOf(PAGE, '/es')).toEqual([{ href: '/api/contact?lang=es', path: '/api/contact' }]);
  });

  it('names the page and an address no browser can read', () => {
    expect(() => formTargetsOf('<form action="//"></form>', '/es')).toThrow('/es leads to "//", which is no address');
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
