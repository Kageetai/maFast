# maFast

A local fasting timer for Chrome 144 or later on Android. The timer starts by tap and uses the weekday schedule as a suggestion.

```sh
npm ci
npm run dev
```

Run `npm run lint` and `npm run format:check` to check the code. Run `npm run format` to apply Prettier.

Build and test the production app with mobile Chromium.

```sh
npx playwright install chromium
npm test
```

Run `npm run build` and serve `dist/` over HTTPS to install on Android. Visit the app online first so the service worker can cache it. The [fasting timer plan](docs/plans/fasting-timer-plan.md#proposed-implementation-and-tests) lists the home screen and airplane mode checks.
