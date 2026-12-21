import { defineCollection, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Layout:
//   src/content/projects/<slug>/{tr,en}.md + images    tech zone (tiles → detail page)
//   src/content/games/<slug>/{tr,en}.md + images       game zone (rows → detail page)
// A project/game must exist in both languages (detail pages link to each other).
// The markdown body is our own long description; `repo` + `readme` pull the GitHub README
// in at build time (src/lib/github.ts).

const lang = z.enum(['tr', 'en']);
const status = z.enum(['active', 'released', 'prototype', 'paused', 'archived']);

const links = z
  .object({
    repo: z.url().optional(),
    site: z.url().optional(),
    itch: z.url().optional(),
    steam: z.url().optional(),
    download: z.url().optional(),
    // Playable straight in the browser at this address.
    play: z.url().optional(),
  })
  .default({});

const common = (image: SchemaContext['image']) => ({
  title: z.string(),
  summary: z.string(),
  lang,
  status,
  order: z.number().default(100),
  tags: z.array(z.string()).default([]),
  links,
  // Public GitHub repo ("owner/name") and which README file to show on this language's page.
  repo: z.string().optional(),
  readme: z.string().optional(),
  readmeLang: lang.optional(),
  team: z.array(z.object({ name: z.string(), role: z.string() })).default([]),
  gallery: z.array(z.object({ src: image(), alt: z.string() })).default([]),
  // Short looping gameplay clips (WebM under public/, played muted on the detail page).
  clips: z.array(z.object({ src: z.string(), title: z.string() })).default([]),
  // Row card: wide image, frame/glow colours in the item's own style, hover particle effect.
  thumb: image().optional(),
  accent: z.tuple([z.string(), z.string()]).default(['#8cc8ec', '#a8cfae']),
  fx: z.enum(['flame', 'siren', 'stars', 'matrix', 'typing', 'beacon', 'rating']).optional(),
  // Short achievement line shown on the card and detail hero (e.g. a jam placement).
  award: z.string().optional(),
});

const projects = defineCollection({
  loader: glob({ pattern: '*/{tr,en}.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      ...common(image),
      kind: z.enum(['software', 'tool', 'localization', 'web', 'other']),
      logo: image().optional(),
      // Fallback tile when there is no logo image.
      monogram: z.object({ text: z.string().max(3), color: z.string() }).optional(),
    }),
});

const games = defineCollection({
  loader: glob({ pattern: '*/{tr,en}.md', base: './src/content/games' }),
  schema: ({ image }) =>
    z.object({
      ...common(image),
      genre: z.string(),
      engine: z.string().optional(),
      platforms: z.array(z.string()).default([]),
      jam: z.string().optional(),
      // Gives the game its own full section on the Tuz Limon page; games without it are cards.
      showcase: z
        .object({
          stamp: z.string(),
          credit: z.string().optional(),
          clip: z.string(),
          poster: z.string(),
          tone: z.enum(['night', 'ember']).default('night'),
        })
        .optional(),
      // Detail page backdrop; the games list always uses the zone's grid.
      backdrop: z.enum(['grid', 'storm', 'kitchen', 'sea', 'orbit', 'tavern']).default('grid'),
    }),
});

export const collections = { projects, games };
