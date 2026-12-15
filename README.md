# Guess the Flag

A free party game for 2–5 players sharing one screen. Play it at
**[guess-the-flag.ondrejsevcik.com](https://guess-the-flag.ondrejsevcik.com)**.

## How to play

1. Pick the number of players and a continent, then tap **Start game**.
2. The highlighted player says which country the flag belongs to.
3. Tap **Show me** to see the answer, then 👍 if they got it (+1 point) or 👎 if not. The turn passes on.
4. When the flags run out, the highest score wins.

No accounts, no ads, nothing to install.

## Development

```
npm install
npm run dev      # local server
npm run check    # typecheck, unit and browser tests
```

See [CLAUDE.md](CLAUDE.md) for the code layout and rules.

## Deploying

Hosted on Cloudflare Workers. One-time setup in the Cloudflare dashboard:

1. Open **Workers & Pages → Create → Import a repository** and pick this repo.
2. Keep the project name `guess-the-flag` and set the production branch to `master`.
3. Build command `npm run build`, deploy command `npx wrangler deploy`.

Every push to `master` then deploys. The first deploy creates the subdomain
and its certificate.

## License

Code: [MIT](LICENSE). Flag images: public domain, from [Flagpedia](https://flagpedia.net).
