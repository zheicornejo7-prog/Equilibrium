<<<<<<< HEAD
# Equilibrium V2

An AI-assisted knowledge hub with a public website and a private editorial workflow. AI creates researched article drafts; an administrator reviews and approves each article before it is published.

## Architecture

- `public/`: static public website and private publishing dashboard UI
- `functions/`: Cloudflare Pages Functions API
- `content/articles/`: approved article JSON files committed to GitHub
- `scripts/build.mjs`: builds the static site and article index
- `.github/workflows/ai-draft.yml`: scheduled/manual draft generation

## Requirements

- GitHub repository
- Cloudflare account and Pages project
- OpenAI API account with API billing configured
- Cloudflare KV namespace for pending drafts
- GitHub fine-grained token with Contents read/write access to this repository

## 1. Upload to GitHub

Copy the project files into the root of your existing `Equilibrium` repository. Keep the repository's `main` branch. Commit and push the files.

## 2. Create the Cloudflare Pages project

In Cloudflare Dashboard:
1. Open Workers & Pages.
2. Create an application and choose Pages.
3. Import the GitHub repository `Equilibrium`.
4. Set production branch to `main`.
5. Set build command to `npm run build`.
6. Set build output directory to `dist`.
7. Deploy.

Cloudflare Pages Git integration automatically deploys future commits pushed to the connected production branch.

## 3. Create a KV namespace

In Cloudflare Dashboard, open Workers & Pages > KV and create a namespace named `EQUILIBRIUM_DRAFTS`.

Open the Pages project > Settings > Functions > KV namespace bindings. Add:
- Variable name: `DRAFTS`
- KV namespace: `EQUILIBRIUM_DRAFTS`

Save and redeploy the project.

## 4. Add Cloudflare secrets and variables

In Pages project > Settings > Variables and Secrets, add these for Production:

Secrets:
- `OPENAI_API_KEY`: your OpenAI API key
- `ADMIN_TOKEN`: a long, unique random secret used to access the private publishing dashboard
- `GITHUB_TOKEN`: fine-grained GitHub token with Contents read/write access to this repository

Variables:
- `OPENAI_MODEL`: `gpt-6.2-astra` (change to a model available to your API account if needed)
- `GITHUB_OWNER`: your GitHub username or organization
- `GITHUB_REPO`: `Equilibrium`
- `GITHUB_BRANCH`: `main`

Never put any of these secrets in `public/`, HTML, JavaScript, or GitHub commits. Keep the admin token private. Do not share it in chat.

## 5. Create the GitHub token

In GitHub Settings > Developer settings > Personal access tokens > Fine-grained tokens:
- Select only the `Equilibrium` repository.
- Grant repository permission `Contents: Read and write`.
- Create the token and add it as the Cloudflare `GITHUB_TOKEN` secret.

Use a parent/guardian's help for account, billing, and payment arrangements that require an adult. Do not bypass platform age requirements.

## 6. Open the publishing dashboard

Visit `https://YOUR-PROJECT.pages.dev/admin.html`.

Enter the `ADMIN_TOKEN` when prompted. The dashboard keeps the token in page memory for that session; it does not save it to local storage.

Generate a draft, review the article and its sources, and select **Approve and publish**. The API commits the approved article to `content/articles/`. Cloudflare then rebuilds the public site.

## 7. Configure scheduled drafts

In GitHub repository Settings > Secrets and variables > Actions, add:

- `EQUILIBRIUM_API_URL`: your full Cloudflare Pages URL, such as `https://your-project.pages.dev`
- `EQUILIBRIUM_ADMIN_TOKEN`: the same value as the Cloudflare `ADMIN_TOKEN`

The workflow runs Monday, Wednesday, and Friday at 01:00 UTC (09:00 Philippine time), generating drafts only. You still approve each draft in `/admin.html`.

You can also run it manually from GitHub Actions > Equilibrium AI draft generator > Run workflow.

## 8. Local preview

Install Node.js 20 or newer. In the project directory run:

```bash
npm run build
```

Serve the `dist` directory with any local static server. Cloudflare Pages Functions need the Cloudflare development environment to run locally; the public static site can be previewed independently.

## Important production notes

- The Privacy and Disclosure pages are starter templates and must be updated to match actual analytics, cookies, advertising, and affiliate providers before launch.
- The API currently stores pending drafts in KV for 30 days.
- AI research and source URLs must be checked. A URL returned by AI is not proof that the page supports the claim.
- The first version has no public comments, user accounts, newsletter collection, or visitor-submitted content.
- Add rate limits, monitoring, backup/recovery, and a reviewed privacy/cookie setup before opening the system widely.
- Never publish unreviewed AI output or use automated traffic/clicks to inflate advertising revenue.
- Advertising and affiliate accounts have eligibility, age, location, traffic, and payment requirements. Check the current terms before applying.
=======
# Equilibrium
>>>>>>> origin/main
