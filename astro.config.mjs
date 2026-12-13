import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

const url = new URL(process.env.SITE_URL || 'http://localhost:4321/');
export default defineConfig({
  site: url.origin,
  base: url.pathname,
  trailingSlash: 'always',
  integrations: [mdx(), sitemap()],
  output: 'static',
  vite: {
    server: {
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem,key}',
          '**/.git/**',
          '**/private/**',
          '**/_private/**',
          '**/studio/**',
        ],
      },
    },
  },
  devToolbar: { enabled: false },
  markdown: {
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
});
