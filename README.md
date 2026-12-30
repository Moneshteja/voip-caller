# VoIP Caller — Free Calls to Real Phones

A free web page that helps you call a real mobile phone over the internet. You need only a browser and an internet connection. No SIM, no plan, no app on the other phone, and no paid calling account.

**Live app:** https://voip-caller-fv12nz.freebuff.site

> **The other person answers on a normal phone.** They do not need to install anything.

---

## What this app does

1. You type the number you want to call (with the country code).
2. You pick one of 7 free calling services (PopTox, Call2Friends, iEvaphone, FreeCallMe, HelloAirDial, TelHey, Globfone).
3. The page copies the number to your clipboard and opens the service in a new tab.
4. You paste the number in the service, press **Call**, allow the microphone, and wait for the other person to answer.

There is also an optional **"Your number"** section. It opens Call2Friends "Call my Phone", which rings your own phone for free (useful to find a lost phone).

---

## Honest limits (please read)

- **No free service fills in the number from a link.** Their pages do not read a number from the URL. So this page copies the number for you. You paste it and press Call. This is a limit of the free services, not a bug.
- **The other person sees the service's number, not your number.** For PopTox it is `218-414-1141`. They cannot call you back on that number.
- **Your number is not masked or hidden by this app.** Showing your own number to the other person needs a verified paid account on the service.
- **Free calling time is short and limited each day.** Limits can change at any time. For example: iEvaphone gives 1–2 free minutes, HelloAirDial and TelHey give 1 free minute for the first call.
- **More calls need a paid account** on the service. There is no free, unlimited calling to any mobile in the world.
- **Keep the service tab open** during the call. The call uses your internet data. The microphone works best on Chrome or Edge.
- **No SMS.** SMS is not part of the current page. (Some SMS API routes still exist in the Worker code but the page does not call them.)
- **Legal use only.** Do not use this for prank calls, harassment, spam, or to hide who you are. Faking caller ID is illegal in India. Spam can get your network address blocked by the free services.

---

## The free services used

| Service | Free offer | Account | Notes |
| --- | --- | --- | --- |
| [PopTox](https://www.poptox.com/) | Free calls, a few times a day per number | None | 246 countries incl. India. Caller ID: 218-414-1141 |
| [Call2Friends](https://call2friends.com/free-calls) | A few short free calls a day | None | Free destinations incl. India, US, UK |
| [iEvaphone](https://ievaphone.com/) | 1–2 free minutes, about 1–2 calls per 24 h | None | Main countries only (India, US, UK, Pakistan...) |
| [FreeCallMe](https://freecallme.com/call) | First call free up to $0.25 of call time | Free sign up (Google/email) | 220+ countries |
| [HelloAirDial](https://www.helloairdial.com/) | First call free up to 1 minute | Google/email sign in | Top-up from $5 for more |
| [TelHey](https://telhey.com/free-call-online) | First call free up to 1 minute | Google/email sign in | 190+ countries |
| [Globfone](https://globfone.com/call-phone) | Limited free credits | Free account + verification | Supported countries only |

These are third-party services. Their offers, limits and numbers can change at any time. This project does not own or control them.

---

## Tech stack

- **React 19 + TypeScript + Vite** for the page
- **Hono** on **Cloudflare Workers** for the small backend (`/api/health`)
- **Bun** for install and scripts
- No database, no login, no tracking

---

## Run it locally

You need [Bun](https://bun.sh/) and Node.js.

```sh
bun install
bun run dev        # starts Vite on http://localhost:5173 (binds 0.0.0.0)
bun run typecheck  # TypeScript check for browser + worker
bun run build      # builds the page and worker into dist/
```

Open the URL that Vite prints.

---

## Project structure

```
index.html                  entry HTML
src/
  client/
    main.tsx                the whole page: form, service list, steps
    style.css               dark theme styles
  worker/
    index.ts                Worker entry
    app.ts                  Hono API: /api/health (+ legacy SMS/realtime routes)
    auth.ts                 env types and origin helpers
  shared/types.ts           shared types
scripts/postbuild.mjs       removes source maps from dist/
freebuff-realtime/          local copy of the realtime helper imported by app.ts
wrangler.jsonc              Cloudflare Workers config (assets + DO binding)
deploy.json                 Freebuff Sites deploy manifest
vite.config.ts              Vite + Cloudflare plugin
```

### How to change the service list

Edit the `SERVICES` array in `src/client/main.tsx`. Each entry has `id`, `name`, `url`, `good`, `free`, `callerId`, and `account`. To change the "ring my phone" link, edit `RING_ME_URL`.

---

## Deploy

This app is hosted on Freebuff Sites (Cloudflare Workers).

1. Set the target environment (production or preview).
2. Run `bun run build`.
3. Deploy `deploy.json` from the `dist/` output.

To run on your own Cloudflare account instead, use Wrangler:

```sh
bun run build
npx wrangler deploy
```

Note: `wrangler.jsonc` refers to a Durable Object class `FreebuffRealtime` from a script named `freebuff-sites-realtime-local`. If you deploy outside Freebuff Sites and do not need realtime, remove the `durable_objects` binding first.

No secrets are required for the free-call page.

---

## Optional environment variables

The Worker code still has unused SMS routes. They need no keys to be ignored. If you want to enable them, set these as Worker secrets (never commit them):

| Variable | Used by |
| --- | --- |
| `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID` | textbee (free, 300 SMS/month, needs an Android phone gateway) |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | Twilio (paid) |
| `SENT_API_KEY`, `SENT_PROJECT_ID` | Sent (paid) |

Free SMS to India from Textbelt was blocked in testing ("free SMS are disabled for this country due to abuse"). That is why the page skips SMS.

---

## What was tested

- Typecheck and production build pass.
- Production page loads and the API health check returns `{"ok":true}`.
- Empty number shows an error.
- A valid number copies the number and opens the chosen free service in a new tab.
- The "ring my phone" button opens Call2Friends "Call my Phone" and copies your number.

**Not tested:** a real end-to-end call (needs a real phone and microphone). Free-service country coverage for a specific number can vary.

---

## License

No license file is included. All rights belong to the repository owner. Third-party services keep their own terms.
