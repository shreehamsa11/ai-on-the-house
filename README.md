# AI on the House

[Public website](https://ai-on-the-house.shreehamsa11.chatgpt.site) • [Release source](https://github.com/shreehamsa11/ai-on-the-house/tree/main)

## Launch on GitHub Pages

1. Sign in to GitHub as the repository administrator. Open https://github.com/shreehamsa11/ai-on-the-house/settings/pages or use the repository Settings tab and select Pages under Code and automation.
2. Under Build and deployment choose Deploy from a branch. Select gh-pages and / (root). Click Save. That branch already contains the built index.html, assets and .nojekyll. The source branch is for development.
3. Open Actions and wait for pages build and deployment to finish. If Actions is disabled, enable it under Settings → Actions → General if allowed by your organization. For a failed run open the failed step and read its log before retrying.
4. Return to Pages and click Visit site. Expected address after activation is https://shreehamsa11.github.io/ai-on-the-house/ unless a custom domain is set. Enable Enforce HTTPS when available.
5. Test in a signed-out window. Search Python, open a result, save and compare two courses, check My learning after refresh and test the Discovery Lab. Verify that #owner and #discovery show no owner tools. Saved items belong to each browser and domain separately.

## Netlify or Vercel

1. Sign in to your host with GitHub and authorize access to shreehamsa11/ai-on-the-house.
2. Netlify users choose Add new project → Import an existing project → GitHub. Vercel users choose Add New → Project → Import Git Repository.
3. Select this repository. Use main as the production branch and the repository root as the project root. For Vercel select Vite. Use Node 22.12+ (22.x), install with npm ci, build with npm run build and publish dist. The repository includes netlify.toml and vercel.json. No API keys or environment variables are required.
4. Choose Deploy and check the build log. Open the assigned HTTPS domain and repeat the signed-out checks. Confirm automatic production deployments use main in the host's Git settings. Each host is independent.

## Local setup and future updates

Install Git, Node 22.12+ and npm. Use these commands in a terminal.

```sh
git clone --branch main https://github.com/shreehamsa11/ai-on-the-house.git
cd ai-on-the-house
npm ci
npm run dev
```

Open the printed URL. Stop with Ctrl+C. Edit the reviewed course records in discovery/public.json and the reading resources and baseline details in data.js. Use trusted, reviewed plain text and official HTTPS URLs only. Verify evidence, credential terms and dates before release. Build and serve the output.

```sh
npm run build
npx vite preview --port 3000
```

On Linux with /usr/bin/chromium run npm test, node search-check.mjs and node lab-check.mjs in another terminal. Review git diff, stage the intended files, commit and push main. Use the following from the source directory to update the existing Pages branch on Linux or macOS with rsync installed. Use a fresh sibling directory and check its location before syncing. The sync removes obsolete deployed files only in that dedicated checkout.

```sh
git worktree add -b publish-pages ../house-pages origin/gh-pages
rsync -av --delete --exclude=.git --exclude=.nojekyll dist/ ../house-pages/
touch ../house-pages/.nojekyll
git -C ../house-pages add -A
git -C ../house-pages commit -m "Update public build"
git -C ../house-pages push origin HEAD:gh-pages
```

On subsequent releases replace the worktree add command with git -C ../house-pages pull --ff-only origin gh-pages. Revert a bad source change with git revert COMMIT_SHA, rebuild and republish. For Sites, publish the same updated build separately through Sites and verify public access. Git pushes alone do not update Sites.

## Access and discovery

The separate owner Site uses ChatGPT account access. Keep it owner-only. It displays a release snapshot and links to GitHub edits. Republish its snapshot after changes. Never put owner files, credentials, databases or exports with private records in the public deployment.

The public browser app uses the reviewed static catalogue. Daily discovery is off. Python scripts in discovery are offline development tools. Keep them and their private endpoints off public servers. The former simulation and design review remain in Git history. Do not deploy a review branch.
