# lukenapier.github.io

- `/`: the homepage, a universe with two galaxy clusters. No libraries and no build step.
  - `sky.js` draws everything with WebGL2: shapes, galaxies and the fall between places.
  - `universe.js` decides where you are from the address after the `#`, and holds the list of projects.
  - `personal/` is the private part. It is only code. The writing itself lives in a separate private repo, `lucashole-private`, as Markdown files.
- `/wheelbite/`: the electric longboard builder. See its own README.

## How the private part stays private

- The site talks straight to GitHub from your browser with a key that can open only `lucashole-private`. It refuses to work if that repo is ever public.
- On each device the key and all cached writing are encrypted with your passphrase (PBKDF2, AES-GCM). Forgetting the passphrase loses nothing: make a new key and set up again.
- A share link points to an unlisted gist holding an encrypted copy of one piece. The key to read it exists only in the link.
- Deleting an entry removes the file, but the repo's Git history still has old versions.
- Every page on `lukenapier.github.io` shares browser storage, so don't host code you don't trust there.

`npm test` checks the homepage's text, map and QR code. Pushing to `master` runs those and the Wheelbite checks, then publishes to GitHub Pages.
