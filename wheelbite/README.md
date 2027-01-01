# Wheelbite

Pick every part of a custom electric longboard and know it fits before you buy.

Plain HTML, CSS and JavaScript with no build step. Serve the folder with any web server.

- `js/catalog.js`: the parts, plus placeholder build and shipping fees
- `js/fit.js`: compatibility rules, ride estimates, small parts and the build suggester
- `js/starters.js`: ready-made builds
- `js/board.js`: the to-scale drawing
- `js/board3d.js`: the spinnable 3D model, built from the same measurements
- `js/gallery.js`: reads riders' posts from GitHub issues
- `js/app.js`: pages and interaction

Run the checks with `npm test`.

## Real builds page

"Post my board" opens a prefilled GitHub issue on `lukenapier/lukenapier.github.io`. Nothing shows on the site until someone with access to that repo adds the label `build` to the issue. Remove the label, or close the issue, to take a board down.

## Estimates

Ride feel, bushing advice, speed, range and hill numbers are rules of thumb in `js/fit.js`, not measurements.

Checkout is a demo. Prices marked `listed` came from a store page or listing and are not live. Prices marked `estimate`, and the battery and enclosure sizes, still need confirming with vendors.
