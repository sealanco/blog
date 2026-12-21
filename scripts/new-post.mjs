#!/usr/bin/env node
/**
 * Create a new Markdown post with valid frontmatter.
 *
 * Usage:
 *   pnpm new "My new post"
 *   pnpm new -- "My new post" --tags emacs,bash --description "What it is about" --draft
 *   node scripts/new-post.mjs "My new post" --slug my-post --tags linux,gnu
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const POSTS_DIR = join(ROOT, 'src', 'content', 'posts');

const HELP = `
Create a new post for sealanco.blog.

Usage:
  pnpm new "Post title" [options]

Options:
  --slug <slug>          URL slug (default: derived from the title)
  --tags <a,b,c>         Comma-separated tags (default: notes)
  --description <text>   Short description used in cards, meta tags and RSS
  --date <YYYY-MM-DD>    Publication date (default: today)
  --featured             Mark the post as featured
  --draft                Mark the post as a draft (hidden from the site)
  -h, --help             Show this help

Examples:
  pnpm new "Why I still love Make"
  pnpm new -- "Emacs completion, part 2" --tags emacs,programming --description "A follow-up on Vertico and friends." --draft
`;

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  console.error('Run with --help to see usage.');
  process.exit(1);
}

function today() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function yamlString(value) {
  return JSON.stringify(value.replace(/\r?\n/g, ' ').trim());
}

function yamlTag(value) {
  const tag = value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9-]*$/.test(tag) ? tag : yamlString(tag);
}

function parseArgs(rawArgv) {
  // Package managers may or may not forward the `--` separator; ignore a leading one.
  const argv = rawArgv[0] === '--' ? rawArgv.slice(1) : rawArgv;
  const options = { tags: [], description: '', slug: '', date: '', featured: false, draft: false };
  const positional = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      console.log(HELP.trim());
      process.exit(0);
    }
    if (arg === '--featured') {
      options.featured = true;
      continue;
    }
    if (arg === '--draft') {
      options.draft = true;
      continue;
    }
    if (arg.startsWith('--')) {
      const [key, ...rest] = arg.slice(2).split('=');
      const inline = rest.join('=');
      const takesValue = ['slug', 'tags', 'description', 'date'];
      if (!takesValue.includes(key)) fail(`Unknown option: --${key}`);
      const value = inline || argv[++i];
      if (!value) fail(`Option --${key} needs a value.`);
      if (key === 'tags') {
        options.tags = value
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean);
      } else {
        options[key] = value.trim();
      }
      continue;
    }
    positional.push(arg);
  }

  options.title = positional.join(' ').trim();
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (!options.title && stdin.isTTY) {
    const rl = createInterface({ input: stdin, output: stdout });
    try {
      options.title = (await rl.question('Post title: ')).trim();
    } finally {
      rl.close();
    }
  }

  if (!options.title) fail('A post title is required.');
  if (options.title.length < 3) fail('The title must be at least 3 characters long.');

  if (!options.date) options.date = today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(options.date) || Number.isNaN(Date.parse(`${options.date}T00:00:00Z`))) {
    fail('The date must use the YYYY-MM-DD format.');
  }

  const slug = slugify(options.slug || options.title);
  if (!slug) fail('Could not derive a slug from the title. Pass --slug explicitly.');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    fail('The slug may only contain lowercase letters, digits and single hyphens.');
  }

  const tags = options.tags.length > 0 ? Array.from(new Set(options.tags.map((tag) => tag.toLowerCase()))) : ['notes'];
  if (tags.length > 6) fail('Please use at most 6 tags per post.');

  const description =
    options.description || 'A new note on sealanco.blog. Replace this sentence with a short, specific summary before publishing.';
  if (description.length < 20) fail('The description must be at least 20 characters long.');
  if (description.length > 320) fail('The description must be 320 characters or fewer.');

  const filePath = join(POSTS_DIR, `${slug}.md`);
  if (existsSync(filePath)) {
    fail(`A post with that slug already exists: src/content/posts/${slug}.md`);
  }

  const lines = [
    '---',
    `title: ${yamlString(options.title)}`,
    `description: ${yamlString(description)}`,
    `pubDate: ${options.date}`,
    `tags: [${tags.map(yamlTag).join(', ')}]`,
  ];
  if (options.featured) lines.push('featured: true');
  if (options.draft) lines.push('draft: true');
  lines.push('---', '');
  lines.push(
    'Replace this paragraph with the opening of your post. A good introduction tells the reader what problem this',
    'solves, who it is for, and why they should keep reading.',
    '',
    '## First section',
    '',
    'Start writing here. Code blocks use fenced triple backticks, and images live in `public/` or `src/assets/`.',
    '',
    '## Second section',
    '',
    'Keep going. Delete any sections you do not need, and check the preview before you publish.',
    '',
  );

  mkdirSync(POSTS_DIR, { recursive: true });
  writeFileSync(filePath, lines.join('\n'), 'utf8');

  console.log(`\n✔ Created src/content/posts/${slug}.md\n`);
  console.log('Next steps:');
  console.log('  1. Edit the title, description and body of the new file.');
  console.log('  2. Run `pnpm dev` and open http://localhost:4321/blog/ to preview it.');
  console.log(`  3. When it is ready: git add . && git commit -m "post: ${options.title.replace(/"/g, '\\"')}"`);
  if (options.draft) console.log('  4. Remove `draft: true` from the frontmatter when you are ready to publish.');
  console.log('');
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
});
