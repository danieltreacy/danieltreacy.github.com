# Likes Worker

A Cloudflare Worker that stores like counts for the notes at `/notes/`.
Counts are kept in a D1 database. Everything here fits in Cloudflare's free tier.

## One-time setup

```bash
cd likes-worker
npx wrangler login
npx wrangler d1 create notes-likes
```

Copy the `database_id` it prints into `wrangler.toml`, then:

```bash
npx wrangler d1 execute notes-likes --remote --file=schema.sql
npx wrangler deploy
```

`deploy` prints the Worker's URL, something like
`https://notes-likes.<your-subdomain>.workers.dev`. Put that in `_config.yml`
as `likes_api` (no trailing slash). The like buttons appear once it's set.

## Running it locally

```bash
npx wrangler d1 execute notes-likes --local --file=schema.sql
npx wrangler dev
```

That serves the Worker at `http://localhost:8787` with a local database. To
point the site at it, build with `likes_api: "http://localhost:8787"`.
Local likes are still checked against the live site's `/notes/ids.json`
(`SITE_URL`), so only published notes can be liked.

## Looking at or fixing counts

```bash
npx wrangler d1 execute notes-likes --remote --command "SELECT * FROM likes ORDER BY count DESC"
npx wrangler d1 execute notes-likes --remote --command "UPDATE likes SET count = 0 WHERE id = '20261130-143200'"
```
