import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { startsWith } from '../../../tests/regexp'
import { expect, test } from '../../../tests/story'
import {
  DEFAULT_TENANT_NAME,
  LIMITED_TENANT_NAME,
  OTHER_TENANT_NAME,
} from '../../fixtures/platform/tenants'

const trigger = (page: Page) => page.getByRole('button', { name: 'Export conversation' })
const settings = (page: Page) => page.getByRole('button', { name: 'Settings', exact: true })
const userTab = (page: Page) => page.getByRole('tab', { name: 'Conversation export' })
const adminTab = (page: Page) => page.getByRole('tab', { name: 'Export permissions' })
const done = (page: Page) => page.getByRole('button', { name: 'Done', exact: true })

test('switching tenants applies the new policy to the same saved chat', async ({ story, page }) => {
  await story.open('recipes-chat--conversation')
  await expect(trigger(page)).toBeVisible()
  const switchTenant = async (name: RegExp) => {
    await page.getByRole('button', { name: /^Switch tenant/ }).click()
    await page
      .getByRole('dialog', { name: /^Switch tenant/ })
      .getByRole('button', { name })
      .click()
    await page
      .getByRole('link', { name: /Failed syncs this week and who owns them/ })
      .first()
      .click()
  }
  await switchTenant(startsWith(LIMITED_TENANT_NAME))
  await trigger(page).click()
  await expect(page.getByRole('menuitem')).toHaveCount(2)
  await expect(page.getByRole('menuitem', { name: /diagnostics/i })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await switchTenant(startsWith(OTHER_TENANT_NAME))
  await expect(trigger(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toHaveCount(0)
  await settings(page).click()
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  await expect(userTab(page)).toHaveCount(0)
  await expect(adminTab(page)).toHaveCount(0)
  await done(page).click()
  await switchTenant(startsWith(DEFAULT_TENANT_NAME))
  await trigger(page).click()
  await expect(page.getByRole('menuitem')).toHaveCount(3)
})

test('preferences can narrow a tenant policy and a reset never widens it', async ({
  story,
  page,
}) => {
  await story.open('recipes-chat--export-limited')
  await settings(page).click()
  await userTab(page).click()
  await expect(adminTab(page)).toHaveCount(0)
  await expect(page.getByRole('switch', { name: /diagnostics/i })).toHaveCount(0)
  await page.getByRole('switch', { name: /Copy conversation/ }).click()
  await done(page).click()
  await page.reload()
  await trigger(page).click()
  await expect(page.getByRole('menuitem')).toHaveCount(1)
  await expect(page.getByRole('menuitem', { name: /Save as PDF/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await settings(page).click()
  await userTab(page).click()
  await page.getByRole('switch', { name: /^Show Export/ }).click()
  await done(page).click()
  await expect(trigger(page)).toHaveCount(0)
  await settings(page).click()
  await userTab(page).click()
  await page.getByRole('button', { name: 'Reset export options' }).click()
  await done(page).click()
  await trigger(page).click()
  await expect(page.getByRole('menuitem')).toHaveCount(2)
  await expect(page.getByRole('menuitem', { name: /diagnostics/i })).toHaveCount(0)
})

test('administrators can hide the entire menu, then allow just copy in both views', async ({
  story,
  page,
}) => {
  await story.open('recipes-chat--export-admin')
  await settings(page).click()
  await adminTab(page).click()
  const master = page.getByRole('switch', { name: /Allow conversation export/ })
  await master.click()
  await expect(userTab(page)).toHaveCount(0)
  await done(page).click()
  await expect(trigger(page)).toHaveCount(0)
  await settings(page).click()
  await adminTab(page).click()
  await master.click()
  await page.getByRole('switch', { name: /Print/ }).click()
  await page.getByRole('switch', { name: /diagnostics/i }).click()
  await done(page).click()
  for (const view of ['conversation', 'history']) {
    if (view === 'history')
      await page
        .getByRole('link', { name: /History/ })
        .first()
        .click()
    await trigger(page).click()
    await expect(page.getByRole('menuitem')).toHaveCount(1)
    await expect(page.getByRole('menuitem', { name: /Copy conversation/ })).toBeVisible()
    await page.keyboard.press('Escape')
  }
})

test('copy uses the selected history transcript, including earlier turns', async ({
  story,
  page,
}) => {
  await story.open('recipes-chat-history--default')
  await page.evaluate(() => {
    navigator.clipboard.writeText = async (text) => {
      document.body.dataset.copied = text
    }
  })
  await trigger(page).click()
  await page.getByRole('menuitem', { name: /Copy conversation/ }).click()
  await expect(page.getByText('Conversation copied')).toBeVisible()
  const text = await page.evaluate(() => document.body.dataset.copied)
  expect(text).toContain('Which sources failed to sync this week?')
  expect(text).toContain('[1] Ingestion · sync log')
  expect(text).toContain('Who owns it? Draft a short note')
})

test('downloads diagnostic JSON without questions, answers or payloads', async ({
  story,
  page,
}) => {
  await story.open('recipes-chat--conversation')
  await trigger(page).click()
  const download = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: /Download diagnostics/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^chat-diagnostics-.*\.json$/)
  const json = await readFile(await file.path(), 'utf8')
  expect(json).not.toMatch(/Dana|pricing sheets|Which sources|input|output/i)
  expect(JSON.parse(json)).toMatchObject({ conversationId: 'failed-syncs' })
  expect(JSON.parse(json).messages[1].trace.ms).toBe(8000)
})

test('printing isolates the transcript and clears it after printing', async ({ story, page }) => {
  await story.open('recipes-chat--conversation-dark', { mode: 'dark' })
  // A blank iframe inherits the initial document. Stub only its native print dialog.
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const frame = document.querySelector<HTMLIFrameElement>('iframe[title="Print conversation"]')
      if (!frame?.contentWindow) return
      observer.disconnect()
      frame.contentWindow.print = () => {
        frame.dataset.printed = 'true'
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
  })
  await trigger(page).click()
  await page.getByRole('menuitem', { name: /Print/ }).click()
  const frame = page.frameLocator('iframe[title="Print conversation"]')
  await expect(page.locator('iframe[title="Print conversation"]')).toHaveAttribute(
    'data-printed',
    'true',
  )
  await expect(frame.getByRole('table')).toBeVisible()
  await expect(frame.getByText('[1] Ingestion · sync log')).toBeVisible()
  await expect(frame.getByRole('button')).toHaveCount(0)
  await frame.locator('body').evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await expect(page.locator('iframe[title="Print conversation"]')).toHaveCount(0)
})

test('permissions can lock options on and off without hiding their switches', async ({
  story,
  page,
}) => {
  await story.open('recipes-chat--export-admin')
  await settings(page).click()
  await adminTab(page).click()
  for (const [label, mode] of [
    ['Print / Save as PDF', 'Locked on'],
    ['Download diagnostics', 'Locked off'],
  ]) {
    await page.getByRole('combobox', { name: label + ' permission' }).click()
    await page.getByRole('option', { name: mode }).click()
  }
  await userTab(page).click()
  const diagnostics = page.getByRole('switch', { name: /Download diagnostics/ })
  await expect(diagnostics).toBeDisabled()
  await expect(diagnostics).not.toBeChecked()
  await expect(page.getByRole('switch', { name: /Print/ })).toBeDisabled()
  await page.getByRole('button', { name: 'Reset export options' }).click()
  await expect(diagnostics).not.toBeChecked()
  await done(page).click()
  await trigger(page).click()
  await expect(page.getByRole('menuitem')).toHaveCount(2)
  await expect(page.getByRole('menuitem', { name: /diagnostics/ })).toHaveCount(0)
})

test('configured wording follows the action across settings, Chat and history', async ({
  story,
  page,
}) => {
  await story.open('recipes-chat--export-wording')
  await settings(page).click()
  for (const tab of [adminTab, userTab]) {
    await tab(page).click()
    await expect(
      page.getByRole('switch', { name: /Copy chat.*Copy messages and sources/ }),
    ).toBeVisible()
  }
  await done(page).click()
  for (const view of ['conversation', 'history']) {
    if (view === 'history')
      await page
        .getByRole('link', { name: /History/ })
        .first()
        .click()
    await trigger(page).click()
    await expect(
      page.getByRole('menuitem', { name: /Copy chat.*Copy messages and sources/ }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
  }
})
