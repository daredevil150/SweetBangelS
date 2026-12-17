# sweetBangels

Intentional dating web application built with React, Vite, TypeScript, and Tailwind CSS.

## Local Development

```bash
npm install
npm run dev
```

The dev server starts on `http://localhost:3000`.

## GitHub Pages — Deploy from a Branch

This repository is pre-configured for GitHub Pages **Deploy from a branch** in two ways:

### Option 1: Deploy from `main` branch (`/docs` folder) — Works Immediately

The pre-built static site is included in the `docs/` folder (with relative paths, `404.html`, and `.nojekyll`).

1. Push this repository to GitHub on the `main` branch.
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Select Branch: **`main`** and Folder: **`/docs`**, then click **Save**.

Whenever you make changes later, regenerate `docs/` with:

```bash
npm run build:docs
```

### Option 2: Deploy from `gh-pages` branch (`/ (root)` folder) — Auto-Updated

Every push to `main` runs `.github/workflows/deploy.yml`, builds the latest app, and pushes the compiled site to the `gh-pages` branch automatically.

1. Push this repository to GitHub on the `main` branch (and allow GitHub Actions to run once so the `gh-pages` branch is created).
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Select Branch: **`gh-pages`** and Folder: **`/ (root)`**, then click **Save**.

To publish to `gh-pages` manually from your machine instead:

```bash
npm run deploy:branch
```
