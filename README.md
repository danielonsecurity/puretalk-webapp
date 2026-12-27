# PureTalk web app

The browser app for [PureTalk](https://github.com/danielonsecurity/puretalk),
anonymous chat for communities on Telegram and the web: 1-on-1 matching,
rooms, events, games, the shop, friends, visiting other servers, and the admin
panel with the setup wizard. React, TypeScript, Tailwind, Vite.

## Use

You normally don't build this yourself:

- **Docker on a VPS**: the server's image builds it in (clone this next to
  `puretalk`, see its [docs/INSTALL.md](https://github.com/danielonsecurity/puretalk/blob/main/docs/INSTALL.md)).
- **Cloudflare**: deploy `dist/` to Pages (see the server's
  [docs/DEPLOY.md](https://github.com/danielonsecurity/puretalk/blob/main/docs/DEPLOY.md)).

```sh
npm ci
VITE_API_URL= npm run build      # same-origin API (the usual setup); output in dist/
```

The app uses the server it came from. People can pick another one in the server menu (start page and
*Me*), where they have a separate account.

## Android

[android/](android/README.md) is the same app for Android phones, for F-Droid or your own releases.

## Develop

```sh
npm ci
npm run dev                      # http://localhost:3000, /api proxied to API_PROXY_TARGET
```

Run a local server first (`npm run start:node` in the `puretalk` repository,
port 8787), or point `API_PROXY_TARGET` at another one. Settings:
[.env.example](.env.example).

The server's API and socket protocol are described in its
[docs/ARCHITECTURE.md](https://github.com/danielonsecurity/puretalk/blob/main/docs/ARCHITECTURE.md).

## License

[AGPL-3.0-or-later](LICENSE).
