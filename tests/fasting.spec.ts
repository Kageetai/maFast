import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function openAt(page: Page, date: string) {
  const time = new Date(date)
  await page.clock.install({ time: new Date(time.getTime() - 60_000) })
  await page.clock.pauseAt(time)
  await page.goto('/')
}

test('the timer starts manually and keeps counting until End', async ({ page }) => {
  await openAt(page, '2026-01-08T19:59:00+01:00')
  const start = page.getByRole('button', { name: 'Start fast' })
  const end = page.getByRole('button', { name: 'End fast' })
  const elapsed = page.getByTestId('elapsed')
  await expect(page.getByText('Thursday · 20:00')).toBeVisible()

  await page.clock.fastForward('02:00')
  await expect(start).toBeVisible()
  await page.clock.fastForward('24:59:00')
  await page.reload()
  await expect(start).toBeVisible()
  await expect(page.getByText('Friday · 20:00')).toBeVisible()

  await start.click()
  await expect(page.getByTestId('target')).toHaveText('Sat 13:00')
  await page.clock.fastForward('15:59:00')
  await expect(elapsed).toHaveText('15:59:00')
  await page.clock.fastForward('01:00')
  await expect(elapsed).toHaveText('16:00:00')
  await expect(page.getByText('Goal reached', { exact: true })).toBeVisible()
  await page.clock.fastForward('30:00')
  await expect(elapsed).toHaveText('16:30:00')
  await expect(page.getByText('+30 minutes extra', { exact: true })).toBeVisible()
  await end.click()
  await expect(page.getByText(/Fast ended · 16 hours.*30 minutes total/)).toBeVisible()
  await expect(start).toBeVisible()

  await page.clock.fastForward('07:30:00')
  await expect(start).toBeVisible()
  await start.click()
  await page.clock.fastForward('05:00')
  await end.click()
  await expect(page.getByText('Fast ended · 5 minutes total')).toBeVisible()
  await expect(start).toBeVisible()
})

test('an active fast survives closing and reopening and accepts a corrected start', async ({
  page,
  context,
}) => {
  await page.clock.setFixedTime(new Date('2026-01-09T21:00:00+01:00'))
  await page.goto('/')
  await page.getByRole('button', { name: 'Start fast' }).click()
  await page.close()

  const reopened = await context.newPage()
  await reopened.clock.setFixedTime(new Date('2026-01-10T13:30:00+01:00'))
  await reopened.goto('/')
  await expect(reopened.getByTestId('elapsed')).toHaveText('16:30:00')
  await expect(reopened.getByText('Goal reached', { exact: true })).toBeVisible()

  await reopened.getByRole('button', { name: 'Edit start time' }).click()
  const date = reopened.getByLabel('Start date and time')
  const save = reopened.getByRole('button', { name: 'Save start time' })
  await date.fill('2026-01-10T13:31')
  await save.click()
  await expect(reopened.getByRole('alert')).toHaveText('Start time cannot be in the future.')
  await expect(reopened.getByTestId('target')).toHaveText('Sat 13:00')

  await date.fill('2026-01-09T20:45')
  await save.click()
  await expect(reopened.getByTestId('target')).toHaveText('Sat 12:45')
  await expect(reopened.getByTestId('elapsed')).toHaveText('16:45:00')
  await reopened.reload()
  await expect(reopened.getByTestId('target')).toHaveText('Sat 12:45')
  await reopened.getByRole('button', { name: 'End fast' }).click()
  await reopened.reload()
  await expect(reopened.getByRole('button', { name: 'Start fast' })).toBeVisible()
  await expect(reopened.getByText('Saturday · 20:00')).toBeVisible()
})

test('the duration applies to future fasts and the weekday schedule survives', async ({ page }) => {
  await openAt(page, '2026-01-09T21:15:00+01:00')
  await expect(page.getByText('8 hour eating window')).toBeVisible()
  await page.getByRole('button', { name: 'Schedule', exact: true }).click()
  await expect(page.getByLabel('Fasting duration')).toHaveValue('16')
  await page.getByLabel('Friday', { exact: true }).fill('21:00')
  await page.getByLabel('Saturday', { exact: true }).fill('20:00')
  await page.getByRole('button', { name: 'Save schedule' }).click()
  await expect(page.getByText('Friday · 21:00')).toBeVisible()

  await page.getByRole('button', { name: 'Start fast' }).click()
  await expect(page.getByTestId('target')).toHaveText('Sat 13:15')
  await page.getByRole('button', { name: 'Schedule', exact: true }).click()
  await page.getByLabel('Fasting duration').selectOption('12')
  await expect(page.getByText('12 hour eating window')).toBeVisible()
  await page.getByRole('button', { name: 'Save schedule' }).click()
  await page.reload()
  await expect(page.getByTestId('target')).toHaveText('Sat 13:15')
  await expect(page.getByText('16 hour goal')).toBeVisible()

  await page.clock.fastForward('16:00:00')
  await page.getByRole('button', { name: 'End fast' }).click()
  await expect(page.getByText('Saturday · 20:00')).toBeVisible()
  await page.clock.fastForward('06:45:00')
  await page.getByRole('button', { name: 'Start fast' }).click()
  await expect(page.getByTestId('target')).toHaveText('Sun 08:00')
  await expect(page.getByText('12 hour goal')).toBeVisible()
  await page.getByRole('button', { name: 'End fast' }).click()

  await page.clock.fastForward('24:00:00')
  await page.getByRole('button', { name: 'Start fast' }).click()
  await expect(page.getByTestId('target')).toHaveText('Mon 08:00')
  await page.getByRole('button', { name: 'Schedule', exact: true }).click()
  await expect(page.getByLabel('Friday', { exact: true })).toHaveValue('21:00')
  await expect(page.getByLabel('Saturday', { exact: true })).toHaveValue('20:00')
})

test('the goal measures elapsed hours across the daylight saving change', async ({ page }) => {
  await openAt(page, '2026-03-28T21:00:00+01:00')
  await page.getByRole('button', { name: 'Start fast' }).click()
  await expect(page.getByTestId('target')).toHaveText('Sun 14:00')

  await page.clock.fastForward('15:59:00')
  await expect(page.getByTestId('elapsed')).toHaveText('15:59:00')
  await expect(page.getByText('Goal reached', { exact: true })).toHaveCount(0)
  await page.clock.fastForward('01:00')
  await expect(page.getByTestId('elapsed')).toHaveText('16:00:00')
  await expect(page.getByText('Goal reached', { exact: true })).toBeVisible()
})

for (const { locale, suggestion, start, target } of [
  { locale: 'en-US', suggestion: 'Friday · 8:00 PM', start: 'Fri 9:15 PM', target: 'Sat 1:15 PM' },
  { locale: 'de-DE', suggestion: 'Freitag · 20:00', start: 'Fr., 21:15', target: 'Sa., 13:15' },
]) {
  test.describe(locale, () => {
    test.use({ locale })

    test('formats the suggestion, start, and goal using the browser locale', async ({ page }) => {
      await openAt(page, '2026-01-09T21:15:00+01:00')
      await expect(page.getByText(suggestion, { exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'Start fast' }).click()
      await expect(page.getByText(start, { exact: true })).toBeVisible()
      await expect(page.getByTestId('target')).toHaveText(target)
    })
  })
}

test.describe('a time zone change during a fast', () => {
  // Let this test control the zone through a single CDP session.
  test.use({ timezoneId: '' })

  test('refreshes labels and keeps an open edit in its original zone', async ({
    page,
    context,
  }) => {
    const cdp = await context.newCDPSession(page)
    await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'Europe/Berlin' })
    await openAt(page, '2026-01-09T00:30:00+01:00')
    await page.getByRole('button', { name: 'Start fast' }).click()
    await expect(page.getByText('Fri 00:30', { exact: true })).toBeVisible()
    await expect(page.getByTestId('target')).toHaveText('16:30')

    await page.getByRole('button', { name: 'Edit start time' }).click()
    const start = page.getByLabel('Start date and time')
    await start.fill('2026-01-08T23:45')
    await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'Europe/London' })
    await page.clock.runFor(1000)
    await expect(page.getByText('Thu 23:30', { exact: true })).toBeVisible()
    await expect(page.getByTestId('target')).toHaveText('Fri 15:30')
    await expect(page.getByTestId('elapsed')).toHaveText('00:00:01')
    await expect(start).toHaveValue('2026-01-08T23:45')
    await expect(start).toHaveAccessibleDescription('Europe/Berlin')

    await page.getByRole('button', { name: 'Save start time' }).click()
    await expect(page.getByText('Thu 22:45', { exact: true })).toBeVisible()
    await expect(page.getByTestId('elapsed')).toHaveText('00:45:01')
    await page.getByRole('button', { name: 'End fast' }).click()
    await expect(page.getByText('Thursday · 20:00')).toBeVisible()
  })
})

test('corrections reject skipped and repeated local times and preserve an unchanged start', async ({
  page,
}) => {
  await openAt(page, '2026-10-25T02:15:00+01:00')
  await page.getByRole('button', { name: 'Start fast' }).click()
  await page.getByRole('button', { name: 'Edit start time' }).click()
  const start = page.getByLabel('Start date and time')
  const save = page.getByRole('button', { name: 'Save start time' })

  for (const value of ['2026-03-29T02:30', '2026-10-25T02:10']) {
    await start.fill(value)
    await save.click()
    await expect(page.getByRole('alert')).toHaveText(/clocks can skip or repeat/)
    await expect(page.getByTestId('elapsed')).toHaveText('00:00:00')
  }

  await start.fill('2026-10-25T02:15')
  await save.click()
  await expect(start).toHaveCount(0)
  await expect(page.getByTestId('target')).toHaveText('18:15')
})

test('the production app can reopen, edit the schedule, and run a fast offline', async ({
  page,
  context,
}) => {
  await openAt(page, '2026-01-09T21:00:00+01:00')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  const cdp = await context.newCDPSession(page)
  const installability = await cdp.send('Page.getInstallabilityErrors')
  expect(installability.installabilityErrors).toEqual([])
  await cdp.detach()

  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Schedule', exact: true }).click()
  await page.getByLabel('Friday', { exact: true }).fill('21:30')
  await page.getByRole('button', { name: 'Save schedule' }).click()
  await expect(page.getByText('Friday · 21:30')).toBeVisible()
  await page.getByRole('button', { name: 'Start fast' }).click()

  await page.clock.fastForward('05:00')
  await page.reload()
  await expect(page.getByTestId('elapsed')).toHaveText('00:05:00')
  await page.getByRole('button', { name: 'End fast' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start fast' })).toBeVisible()
  await expect(page.getByText('Friday · 21:30')).toBeVisible()
})
