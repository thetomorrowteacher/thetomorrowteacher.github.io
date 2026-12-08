# The Tomorrow Teacher website

Static site for thetomorrowteacher.org, served free by Cloudflare Workers (static assets).

- `public/` is the whole site. Pages link to each other with relative paths.
- `public/_redirects` sends old Wix addresses to the new pages.
- `wrangler.jsonc` tells Cloudflare to serve `public/`, with `404.html` for missing pages.

## Prototype Suite sign in (`/suite/`)

GitHub sign in through Supabase Auth, in the "PFLX Applications" Supabase project
(separate tables, nothing PFLX uses is touched):

- `suite_members`: allowed emails. Add a row to give someone access.
- `suite_apps`: the five apps and their launch links. Only members can read them.
- `suite_requests`: access requests from signed-in people who are not members yet.

Row-level security enforces all of this; the key in `assets/suite-config.js` is the public
publishable key. supabase-js is vendored in `assets/vendor/` so the page needs no CDN.

To give someone access (Supabase SQL editor):

    insert into suite_members (email) values ('teacher@school.org');

To set a launch link:

    update suite_apps set launch_url = 'https://...' where slug = 'trellis';
