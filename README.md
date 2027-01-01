# lukenapier.github.io

- `/`: the homepage, a universe with two galaxy clusters. No libraries and no build step.
  - `sky.js` draws everything with WebGL2: shapes, galaxies and the fall between places.
  - `universe.js` decides where you are from the address after the `#`, and holds the list of projects.
  - `personal/` is the private part. It is only code. The writing itself lives in a separate private repo, `lucashole-private`, as Markdown files.
  - `personal/cities.txt` is every town over about 500 people, from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), repacked by `tools/pack-cities.mjs`.
  - `personal/world.bin` is coastlines, borders and US state lines from [Natural Earth](https://www.naturalearthdata.com/) and the US Census, packed by `tools/pack-map.mjs`. The globe draws it with the towns as lights. No map server is ever asked, so nobody learns where you look.
  - `personal/landmarks.js` is mountains, parks, lakes and islands from Natural Earth, packed by `tools/pack-landmarks.mjs`. A name it and the town list do not know is kept as typed
  - `personal/space.js` is the sky around the globe: the sun and moon where they really are, air, clouds, northern lights, and trips as streaks of light. `personal/show.js` is the opening, the photos that rise off a place, and the film. Songs attached to a trip or its moments are the film's music.
  - `personal/samples/` are stand-in photos from Flickr (CC BY 2.0, credited in `personal/samples.js` and in the viewer). They only show at places with no photos of their own, and are never saved into an entry.
  - Chess games keep their moves, side lines and notes as standard PGN. Importing asks lichess.org; replaying and analysing do not. Arrows and circles are kept in it the way Lichess writes them (`%cal`, `%csl`), so they survive the trip in both directions.
  - Photos are entries of their own with names, tags and `albums`. Anything joins to anything through `links` (ids, counted from both sides) or `[[names]]`. A travel moment names its `trip`; a room in a rabbit hole names the one above it in `up`.
  - A trip keeps its `places` in its header, each with its own `spots`, pins and photo ids; a moment says which one it was `at`. `when` is there only if the day is not known ("2014"). `personal/places.js` reads pasted lists, and `cities.js` matches names even when misspelled.
  - Header lines a version does not know are kept and written back, and entries are read again when `FORMAT` in `personal/text.js` goes up. Raise it whenever a header key is added, or a browser that synced with the older version will go on showing entries without it.
  - `phone.css` and `personal/phone.js` are what small screens get on top of the same pages: the bottom bar, quick adding, swipes and full-screen photos. Above 720px wide nothing there shows.
  - `app.webmanifest` and `icons/` let it live on a home screen. An iPhone keeps an icon's storage apart from Safari's, so Settings makes that icon from the pairing address.
  - `sw.js` keeps an offline copy on devices where the private part is set up. A new file the page needs must be added to its list.
- `/wheelbite/`: the electric longboard builder. See its own README.

## How the private part stays private

- The site talks straight to GitHub from your browser with a key that can open only `lucashole-private`. It refuses to work if that repo is ever public.
- On each device the key and all cached writing are encrypted with your passphrase (PBKDF2, AES-GCM). Forgetting the passphrase loses nothing: make a new key and set up again.
- A share link points to an unlisted gist holding an encrypted copy of one piece. The key to read it exists only in the link.
- Deleting an entry removes the file, but the repo's Git history still has old versions.
- Every page on `lukenapier.github.io` shares browser storage, so don't host code you don't trust there.

`npm test` checks the homepage's text, map and QR code. Pushing to `master` runs those and the Wheelbite checks, then publishes to GitHub Pages.
