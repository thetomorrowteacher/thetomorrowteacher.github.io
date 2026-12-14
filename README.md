# The Tomorrow Teacher website

Static site for The Tomorrow Teacher. For now it is served free by **GitHub Pages**
from this repo (branch `main`, folder `/`) at https://thetomorrowteacher.github.io/.
Cloudflare is the later plan; `wrangler.jsonc` and `_redirects` are kept for that move.

- The repo root is the whole site. Pages link to each other with relative paths.
- `404.html` is GitHub Pages' not-found page. It uses `<base href="/">` so it works at any depth,
  and sends old `/post/...` and `/blog/...` Wix addresses to `/blog/`.
- GitHub Pages ignores `_redirects`, so each old Wix address and each short app address
  (`/trellis`, `/pflx`, `/nexus-studio`, `/helm`, `/morpheus`) has a small redirect page
  (`<slug>/index.html`). Keep `_redirects` and these pages in step.
- `.nojekyll` tells GitHub Pages to serve the files as they are.

## Prototype Suite sign in

The suite uses one shared login (Trellis school email + PIN) on the suite hub:
https://thetomorrowteacher.github.io/tttps-hub/ (repo `thetomorrowteacher/tttps-hub`).
"Beta sign in" on the Prototype Suite page and the old `/suite/` address both go there.

## Custom domain (later, needs Ennis's go-ahead)

thetomorrowteacher.org still points at Wix. Pointing it here means adding a `CNAME` file and
changing DNS at GoDaddy (keep the MX records for email). Not done yet.
