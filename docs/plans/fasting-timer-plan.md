# Personal fasting timer

Track a regular fasting routine with a timer that can adapt to a change in dinner plans.

## In scope

- Install the timer from Chrome on Android and launch it from the home screen.
- Keep all timer data in localStorage on this device.
- Set a suggested start time for each weekday.
- **Default to 16:8** (16 hours fasting, 8 hours eating). Changing the fasting duration applies to every fast started afterward, across all weekdays, until changed again. For example, switching to 12:12 sets a 12-hour goal for future fasts. An active fast keeps its original duration.
- **Every fast requires a tap on Start.** The schedule only suggests a time. Passing that time, reopening the app, or finishing a previous fast must never start a session automatically.
- **Only the start time is editable for an individual fast.** Allow corrections after tapping Start, even across midnight. Keep the usual goal duration and future schedule intact.
- **Keep the full duration.** Calculate the target from the actual start, including any corrections. A 16-hour fast starting at 9 pm reaches its goal at 1 pm the next day on a normal night.
- **Keep counting until End.** Show “Goal reached” and the extra time. Ending at 1:30 pm in this example gives a total of 16 hours and 30 minutes. The timer then waits for another tap on Start.
- Allow End at any time, including before the goal.

## What Fastic supports

Fastic lets you set the fasting interval, start and end times, and days of the week. It also documents starting the timer manually. The guides leave open how a late start affects the end time. [Schedule settings](https://fastic.freshdesk.com/support/solutions/articles/47001203941-how-do-i-change-my-fasting-interval-) · [Starting a fast](https://fastic.freshdesk.com/support/solutions/articles/47001204034-do-i-start-my-fasting-timer-after-the-last-bite-)

## Technology stack

Build the PWA with **Vue.js and TypeScript**. Use Vue components for the timer and weekly schedule editor. Keep time calculations in plain TypeScript so tests can run them with a simulated clock.

Use **Playwright Test** with TypeScript for browser integration tests. Run the built app in Chromium with [mobile emulation](https://playwright.dev/docs/emulation). Use [Playwright’s clock](https://playwright.dev/docs/clock) to advance through overnight fasts in seconds.

## Proposed design

Use one timer screen and a weekly schedule editor. Put one duration control above the seven suggested start times. Show the eating window as the remainder of 24 hours.

For example, set Friday to 9 pm and Saturday to 8 pm. Tap Start on Friday at 9:15 pm with 16:8 selected. Switch to 12:12 while fasting. Friday’s target stays at 1:15 pm Saturday. After End, Saturday’s suggestion is still 8 pm. Tapping Start then gives a target of 8 am Sunday.

Save the weekly settings and active fast in localStorage. On Start, save the actual start timestamp and a copy of the duration. On reopening, calculate elapsed time from the timestamp because browsers can pause timers in the background. End clears the active fast. [Browser timer behavior](https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout#timeouts_in_inactive_tabs) · [Local storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)

Serve the app over HTTPS with a manifest and icons for installation. Cache the app files so the timer can reopen offline after the first visit. [PWA installation guide](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)

## Proposed implementation and tests

Automate steps 1–3 through the UI with Playwright. Also load the production build online, wait for the service worker to cache the app, switch the browser context offline and reload. Verify the timer and schedule still work. Keep step 4 as a manual check on a real phone because [Playwright’s Android support](https://playwright.dev/docs/api/class-android) is experimental.

1. **Build the manual timer first.** Cross the suggested start time, skip a day, and reopen the app. Each case must stay idle. Tap Start at 9 pm. Check that the timer shows 15:59 elapsed at 12:59 pm, reaches the goal at 1 pm, and shows 30 minutes extra at 1:30 pm. Test End both early and late. Only Start can begin another fast.
2. **Save and restore the active fast.** Close the app during a fast and reopen after the goal. Check the elapsed time against the saved start. Correct the start to yesterday at 8:45 pm and verify the target shifts to 12:45 pm. Reject future starts. Reload after End and verify the timer stays idle.
3. **Connect the weekly schedule and duration.** Verify that a fresh install shows 16:8. Run the Friday example above and reload after switching to 12:12. Check that the active fast retains its 16-hour goal and the next two fasts each use 12 hours. Confirm that weekday suggestions stay intact. Check that a 16-hour goal still measures 16 elapsed hours across a daylight saving change.
4. **Install and test offline on Android.** Open the HTTPS site in Chrome and use the menu to select Add to Home screen, then Install. Turn on airplane mode. Launch from the home screen, start a fast, lock the phone for five minutes, and verify the elapsed time after unlocking. Close and reopen the app, then end the fast. Reopen offline again to verify it stays idle and retains the schedule. [Chrome installation instructions](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en)

## Planned for a later version

- **Fasting history.** Save completed sessions so the user can review past fasts. Version one stores only settings and the active fast, so it cannot recover earlier sessions when history launches.

## Out of scope

- Recipes, social features, and other features beyond the fasting timer.
