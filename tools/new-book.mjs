#!/usr/bin/env node
// Usage: npm run new-book -- "The title of the book"
// Creates source/books/<slug>/index.md, ready to receive cover.png and the PDF(s).
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const title = process.argv.slice(2).join(' ').trim();
if (!title) {
  console.error('Usage: npm run new-book -- "The title of the book"');
  process.exit(1);
}

const slug = title
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/['’]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const dir = join('source', 'books', slug);
if (existsSync(dir)) {
  console.error(`${dir} already exists.`);
  process.exit(1);
}
mkdirSync(dir, { recursive: true });

const yamlTitle = title.replace(/"/g, '\\"');
writeFileSync(join(dir, 'index.md'), `---
title: "${yamlTitle}"
layout: book
author: "First name Last name"
credits: "written and illustrated by First name Last name"
cover: cover.png            # square image, ~800×800 px
year: ${new Date().getFullYear()}
# order: 1                  # optional: lower numbers appear first in the bookshelf
themes: [Environment, Solidarity]
editions:                   # one line per language, the first one opens by default
  - { lang: English, code: en, pdf: en.pdf }
  - { lang: Français, code: fr, pdf: fr.pdf }
# author_note: author-note.pdf
---
A short summary of the story, two or three sentences, that makes children want to read it.
`);

console.log(`Created ${dir}/index.md
Now add to that folder:
  - cover.png
  - the PDF of each edition (en.pdf, fr.pdf…)`);
