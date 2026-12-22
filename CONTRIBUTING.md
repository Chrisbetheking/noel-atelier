# Contributing

Use Node.js 22.12 or newer. Install dependencies with `npm ci`, then run `npm run dev`.

Start changes from `develop` on a short-lived `feature/` or `fix/` branch. Open a pull request into `develop` with a description, screenshots for visual changes, and test results. Releases merge into `main`.

Run `npm run check` and `npm run test:e2e` before submitting. Install the browser first with `npx playwright install chromium`.

Keep media processing local. Add translations for both locales when introducing interface text. Include a license and attribution for any new assets. Never commit personal photos or credentials.
