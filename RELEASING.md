# Releasing

Releases are made by hand with the TREK plugin SDK. Each one is a `vX.Y.Z` tag, a GitHub release
holding `plugin.zip`, and an entry in the [TREK-Plugins registry](https://github.com/liketrek/TREK-Plugins).

## Version numbers

| Change | Bump | Example |
|---|---|---|
| Bug fix | patch | 1.0.0 → 1.0.1 |
| New feature or new permission | minor | 1.0.0 → 1.1.0 |
| Dropping a TREK version, or breaking saved settings | major | 1.0.0 → 2.0.0 |

- The tag must match `version` in `trek-plugin.json`.
- A published version cannot be replaced. Fix problems in a new version.
- A version asking for new permissions must be approved again by the TREK admin.

## Before you start

- The GitHub repository is public.
- The GitHub CLI (`gh`) is installed and logged in.
- `dev-fixtures.json` exists locally. It is git-ignored, and the tests need it. Use made-up data only.

## Steps

1. Set the version:

   ```
   npm run set-version -- X.Y.Z
   ```

2. Build, test and validate:

   ```
   npm test
   npm run validate
   ```

3. Try the plugin in TREK. `npm run pack` builds a `plugin.zip` you can upload.
4. Update `README.md` and `docs/screenshot.png` if the UI or permissions changed.
5. Commit, including the built files in `server/` and `client/`, and push to `main`.
6. Release:

   ```
   npx trek-plugin publish --repo Rocker2102/trek-plugin-travel-passport --tag vX.Y.Z
   ```

   This checks the plugin, packs it, creates the tag and GitHub release, and opens the registry
   pull request. If a step fails, it removes what that run created, so you can fix and re-run.

7. Wait for the registry checks to pass and a maintainer to merge.

## Signing

Signing (`publish --sign`) is optional and cannot be undone: once a signed version is published,
TREK refuses unsigned updates. If you start signing, back up `~/.trek-plugin/signing.key`.
