# Releasing

## Branches

- `main` contains the deployed release. Pushes trigger GitHub Pages.
- `develop` collects reviewed changes.
- `feature/*` and `fix/*` hold focused work.

## Release checklist

1. Run `npm run check` and `npm run test:e2e` on `develop`.
2. Update the version in `package.json`, the lockfile, and `CHANGELOG.md`.
3. Open a pull request from `develop` to `main` and review the changes.
4. After merging, tag the release on `main` with `git tag -a vX.Y.Z -m "Release vX.Y.Z"` and push the tag.
5. Check the Pages deployment and open the published site. Verify a video export on a supported browser.

The GitHub repository social preview can be set in **Settings → General → Social preview**. Use `docs/social-preview.png` as the upload image.
