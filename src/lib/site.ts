export const SITE = {
  /** Shown in the header and in feeds. */
  name: 'sealanco',
  /** Full author name. */
  author: 'Sérgio A. A. Coutinho',
  authorShort: 'Sérgio Coutinho',
  initials: 'SC',
  tagline: 'Linux, código e liberdade.',
  description:
    'Notes on GNU/Linux, Emacs, Bash, C, Python, and the craft of open source — by Sérgio A. A. Coutinho, a GNU/Linux user from Portugal.',
  locale: 'en',
  language: 'en',
  location: 'Portugal',
  url: import.meta.env.SITE ?? 'https://sealanco.github.io',
  base: import.meta.env.BASE_URL ?? '/blog/',
  github: 'https://github.com/sealanco',
  repo: 'https://github.com/sealanco/blog',
  license: {
    name: 'CC BY-SA 4.0',
    short: 'CC BY-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  codeLicense: {
    name: 'MIT',
    url: 'https://opensource.org/license/mit',
  },
  since: 2026,
} as const;

export const NAV = [
  { label: 'Home', href: '/' },
  { label: 'Writing', href: '/writing/' },
  { label: 'Topics', href: '/topics/' },
  { label: 'About', href: '/about/' },
] as const;
