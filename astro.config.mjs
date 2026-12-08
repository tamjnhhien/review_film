import { defineConfig } from 'astro/config';

// Trang được đăng lên https://tamjnhhien.github.io/review_film/
export default defineConfig({
  site: 'https://tamjnhhien.github.io',
  base: '/review_film',
  trailingSlash: 'always',
});
