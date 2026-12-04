# detalo.github.io

The page at <https://detalo.github.io/>. It lists Detalo's public repositories, loaded live from the GitHub API, so a repository shows up as soon as it is public. Forks, archived repositories and this repository are left out.

Static HTML, CSS and JavaScript, no build step. The fonts (Libre Franklin, Source Serif 4, SIL Open Font License) are served from this repository.

After changing `site.css`, `theme.js` or `app.js`, run `sh tools/stamp.sh`: it puts a version on their links in `index.html`, so a browser never mixes a new page with an old stylesheet from its cache.
