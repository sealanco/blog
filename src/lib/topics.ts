import { tagSlug } from './posts';

export interface TopicMeta {
  slug: string;
  label: string;
  glyph: string;
  color: string;
  blurb: string;
  terminal: string;
  output: string;
}

/** The eight pillars of the blog. New tags added to posts get a generated fallback style. */
export const TOPICS: TopicMeta[] = [
  {
    slug: 'linux',
    label: 'Linux',
    glyph: '>_',
    color: '#ffb454',
    blurb: 'Kernels, desktops, aging laptops and the quiet joy of a machine that obeys you.',
    terminal: 'uname -sr',
    output: 'Linux 6.17 · aarch64 · GNU/Linux',
  },
  {
    slug: 'emacs',
    label: 'Emacs',
    glyph: '(λ)',
    color: '#b39dff',
    blurb: 'The extensible editor as a daily workshop for text, code and thought.',
    terminal: 'M-x org-mode',
    output: 'Org agenda loaded · 0 regrets',
  },
  {
    slug: 'bash',
    label: 'Bash',
    glyph: '$_',
    color: '#9be56f',
    blurb: 'Shell scripts that are readable, safe and still get the job done.',
    terminal: 'set -euo pipefail',
    output: 'exit 0 · no unbound variables',
  },
  {
    slug: 'gnu',
    label: 'GNU',
    glyph: 'GNU',
    color: '#ff7b72',
    blurb: 'Coreutils, the GPL and four decades of free-software infrastructure.',
    terminal: 'info coreutils',
    output: 'GNU coreutils · GPLv3 · since 1987',
  },
  {
    slug: 'c',
    label: 'C',
    glyph: '{C}',
    color: '#6cb6ff',
    blurb: 'Pointers, memory and the small machine that sits between you and the hardware.',
    terminal: 'gcc -Wall -Wextra',
    output: '0 warnings · 0 leaks · 0 mystery',
  },
  {
    slug: 'python',
    label: 'Python',
    glyph: '>>>',
    color: '#f2cc60',
    blurb: 'Explicit, readable Python that future-you will thank you for.',
    terminal: 'import this',
    output: 'Explicit is better than implicit.',
  },
  {
    slug: 'open-source',
    label: 'Open Source',
    glyph: 'git',
    color: '#ff8fb8',
    blurb: 'Licenses, maintainers, contributions and software as a commons.',
    terminal: 'git push origin main',
    output: 'Everything up-to-date · GPL-3.0',
  },
  {
    slug: 'programming',
    label: 'Programming',
    glyph: '</>',
    color: '#6fe3e1',
    blurb: 'Notes on writing code as if people — including you — will read it.',
    terminal: 'while (curious) learn();',
    output: 'curiosity: still compiling…',
  },
];

const FALLBACK_COLORS = ['#6fe3e1', '#ffb454', '#b39dff', '#9be56f', '#ff8fb8', '#6cb6ff', '#f2cc60', '#ff7b72'];

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getTopic(tag: string): TopicMeta {
  const slug = tagSlug(tag);
  const known = TOPICS.find((topic) => topic.slug === slug);
  if (known) return known;

  const color = FALLBACK_COLORS[hashString(slug) % FALLBACK_COLORS.length];
  const label = tag
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return {
    slug: slug || 'notes',
    label: label || 'Notes',
    glyph: label.slice(0, 2).toLowerCase() || '#',
    color,
    blurb: `Notes filed under ${label || 'this topic'}.`,
    terminal: `ls ~/notes/${slug || 'topic'}`,
    output: 'notes, drafts and half-formed ideas',
  };
}
