import assert from "node:assert/strict"
import test, { after, before } from "node:test"
import { pages } from "../navigation.mjs"
import { read } from "../site.mjs"
import { launch, openPage, site } from "./browser.mjs"

let browser
before(async () => { browser = await launch() })
after(async () => { await browser?.close() })

async function fixture(t, options) {
  const { page, errors } = await openPage(browser, options)
  page.setDefaultTimeout(6000)
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  return page
}

const path = new URL(site).pathname

test("desktop search, deep links, copy and color preference", async t => {
  const page = await fixture(t, { colorScheme: "light", permissions: ["clipboard-read", "clipboard-write"] })
  await page.goto(site)
  assert.equal(await page.evaluate(() => performance.getEntriesByType("resource")
    .some(r => r.name.endsWith("/search.json"))), false)
  await page.getByRole("button", { name: "Use dark theme" }).click()
  await page.keyboard.press("Control+k")
  const field = page.getByRole("searchbox")
  await field.fill("call hierarchy")
  const first = page.locator("#matches a").first()
  await first.waitFor()
  assert.equal(await first.getAttribute("href"), path + "features/#call-hierarchy")
  await page.keyboard.press("ArrowDown")
  assert.equal(await page.locator("#matches a").nth(1).getAttribute("aria-current"), "true")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("Enter")
  await page.waitForURL(site + "features/#call-hierarchy")
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark")
  await page.reload()
  await page.getByRole("button", { name: "Use light theme" }).click()
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light")

  await page.locator("#guides").getByRole("link", { name: "Getting started" }).click()
  await page.waitForURL(site + "getting-started/")
  // The draft exercises the section sign, an en dash and an astral emoji.
  const draft = page.locator(".example", { has: page.locator(".language-uslaw") })
  await draft.locator(".copy").click()
  await draft.getByText("Copied").waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), read("examples/observatory.uslaw"))
  const heading = page.locator("aside nav a").nth(1)
  const hash = await heading.getAttribute("href")
  await heading.click()
  await page.waitForURL(site + "getting-started/" + hash)
  const top = await page.locator(hash).evaluate(el => el.getBoundingClientRect().top)
  assert.ok(top > 67 && top < 125, String(top))
  await page.keyboard.press("/")
  await field.fill("doesNotExistInTheGuides")
  await page.locator("#feedback").getByText("No results", { exact: false }).waitFor()
  await page.keyboard.press("Escape")
  assert.equal(await page.locator("dialog[open]").count(), 0)
})

test("the home screenshot opens at full size and closes from the keyboard or backdrop", async t => {
  const page = await fixture(t)
  await page.goto(site)
  const shot = page.locator(".tour .screenshot")
  await shot.scrollIntoViewIfNeeded()
  await shot.locator("img").evaluate(img => img.decode())
  const large = page.locator("#photo[open] img")
  for (const close of [() => page.keyboard.press("Escape"), () => page.mouse.click(4, 4)]) {
    await shot.click()
    await large.evaluate(img => img.decode())
    assert.deepEqual(await large.evaluate(img => [img.naturalWidth, img.naturalHeight]), [1240, 748])
    assert.equal(await page.locator("#photo figcaption").textContent(), await large.getAttribute("alt"))
    await close()
    await page.locator("#photo").waitFor({ state: "hidden" })
  }
  assert.equal(page.url(), site)
})

test("mobile walkthrough zooms the screenshot and moves between guides", async t => {
  const page = await fixture(t, { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true })
  await page.goto(site)
  await page.getByRole("link", { name: "Try these drafts" }).tap()
  await page.waitForURL(site + "getting-started/#try-the-two-drafts")
  await page.locator("article .screenshot").tap()
  const large = page.locator("#photo[open] img")
  await large.evaluate(img => img.decode())
  assert.match(await large.getAttribute("alt"), /Comet log/)
  await page.getByRole("button", { name: "Close screenshot" }).tap()
  const drawer = page.locator("#mobile-nav")
  await page.getByRole("button", { name: "Open navigation" }).tap()
  await page.getByRole("button", { name: "Close navigation" }).tap()
  assert.equal(await drawer.isVisible(), false)
  await page.getByRole("button", { name: "Open navigation" }).tap()
  assert.equal(await drawer.locator('[aria-current="page"]').textContent(), "Getting started")
  await drawer.getByRole("link", { name: "Recognized forms", exact: true }).tap()
  await page.waitForURL(site + "recognized-forms/")
  assert.equal(await drawer.isVisible(), false)
})

test("every page fits a phone viewport, including wide tables and examples", async t => {
  const page = await fixture(t, { viewport: { width: 320, height: 700 }, colorScheme: "dark" })
  for (const address of [...pages.map(p => p.slug && p.slug + "/"), "404.html"]) {
    await page.goto(site + address)
    const { width, clipped } = await page.evaluate(async () => {
      await document.fonts.ready
      // Items squeezed out of the header would not widen the page.
      const clipped = [...document.querySelectorAll(".bar > *")].map(e => e.getBoundingClientRect())
        .filter(box => box.width && (box.left < 0 || box.right > innerWidth)).length
      return { width: document.documentElement.scrollWidth, clipped }
    })
    assert.equal(width, 320, address || "home")
    assert.equal(clipped, 0, address || "home")
  }
})
