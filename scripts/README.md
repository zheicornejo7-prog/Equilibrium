Build script

Run `npm run build` from the project root. It copies `public/` into `dist/` and creates `dist/data/articles.json` from approved JSON files in `content/articles/`.

Published articles are committed to `content/articles/` by the approval endpoint. Cloudflare Pages Git integration then rebuilds and deploys the site.
