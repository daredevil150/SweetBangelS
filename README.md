# sweetBangels

Intentional dating web application built with React, Vite, TypeScript, and Tailwind CSS.

## Local Development

```bash
npm install
npm run dev
```

The dev server starts on `http://localhost:3000`.

## Production Build

```bash
npm run lint
npm run build
```

Static output is written to `dist/` with relative asset paths so it works on both root domains and GitHub Pages subpaths (`https://<username>.github.io/<repo>/`).

## GitHub Branch Deployment (GitHub Pages)

### Option 1: Automatic Deployment via GitHub Actions (Recommended)

1. Push this project to your GitHub repository's `main` branch.
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Every push to `main` (or manual run from the **Actions** tab) runs `.github/workflows/deploy.yml`, type-checks, builds `dist/`, and publishes your live site automatically.

> To deploy from a different branch (e.g. `production` or `deploy`), update the `branches:` list in `.github/workflows/deploy.yml`.

### Option 2: Manual `gh-pages` Branch Deployment

```bash
npm run build:gh-pages
```

Publish the generated `dist/` folder to your `gh-pages` branch and select `gh-pages` as the source branch in **Settings → Pages**.
