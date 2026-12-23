const assert = require('node:assert/strict')
const { chromium } = require('playwright')

async function check() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const failures = []
    page.on('pageerror', error => failures.push(error.message))
    page.on('console', message => { if (message.type() === 'error') failures.push(message.text()) })
    const url = process.env.GUIDE_URL || 'http://127.0.0.1:4173/'
    await page.goto(url)
    await page.evaluate(() => document.fonts.ready)

    for (const width of [320, 360, 540, 768, 960, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      assert.equal(scrollWidth, clientWidth, `Горизонтальная прокрутка при ${width}px`)
    }

    const anchors = page.locator('.skip, .brand, #navigation a, .quick a[href^="#"], .site-footer a[href^="#"]')
    for (const link of await anchors.all()) {
      const target = await link.getAttribute('href')
      await link.focus()
      await link.press('Enter')
      await page.waitForURL(new URL(target, url).href)
      assert.equal(await page.locator(target).count(), 1)
    }
    await page.route('https://**', route => route.fulfill({ body: 'External destination' }))
    for (const link of await page.locator('.quick a[href^="https:"]').all()) {
      const target = await link.getAttribute('href')
      await link.click()
      await page.waitForURL(target)
      await page.goBack()
    }

    const catalog = page.locator('#dorms')
    const disclosures = page.locator('#dorms > summary, #student-benefits > summary, #faq details > summary')
    assert.equal(await page.locator('#student-benefits').count(), 1)
    assert.ok(await page.locator('#student-benefits a[href="https://education.github.com/pack"]').count() > 0)
    assert.equal(await page.locator('#student-discounts').count(), 1)
    assert.ok(!(await page.locator('#course-chat').innerText()).includes('не заменяет чат'))
    for (const summary of await disclosures.all()) {
      await summary.focus()
      await summary.press('Enter')
      assert.equal(await summary.evaluate(el => el.parentElement.open), true, await summary.innerText())
      await summary.press('Space')
      assert.equal(await summary.evaluate(el => el.parentElement.open), false, await summary.innerText())
    }
    const catalogLink = page.locator('#faq a[href="#dorms"]')
    await catalogLink.locator('xpath=ancestor::details').locator('summary').click()
    await catalogLink.click()
    await page.waitForURL(url + '#dorms')
    assert.equal(await catalog.evaluate(el => el.open), true)
    await page.reload()
    await page.locator('#dorms[open]').waitFor()

    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto(url)
    const menu = page.locator('.menu')
    assert.equal(await menu.innerText(), 'Меню')
    await menu.click()
    assert.equal(await menu.getAttribute('aria-expanded'), 'true')
    assert.equal(await menu.innerText(), 'Меню')
    await page.keyboard.press('Escape')
    assert.equal(await menu.getAttribute('aria-expanded'), 'false')
    assert.equal(await menu.innerText(), 'Меню')
    assert.equal(await menu.evaluate(el => el === document.activeElement), true)
    await menu.press('Enter')
    await page.locator('#navigation a[href="#housing"]').click()
    await page.waitForURL(url + '#housing')
    assert.equal(await menu.getAttribute('aria-expanded'), 'false')
    await page.setViewportSize({ width: 320, height: 900 })
    assert.equal(await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
      document.querySelectorAll('details').forEach(item => { item.open = true })
      return document.documentElement.scrollWidth
    }), 320, 'Горизонтальная прокрутка при увеличении текста до 200%')
    assert.deepEqual(failures, [])
    console.log(`PASS: 7 viewport widths, 200% text at 320px, ${await anchors.count()} anchors, 3 external shortcuts, ${await disclosures.count()} keyboard disclosures, catalog deep link, mobile menu, clean console`)
  } finally {
    await browser.close()
  }
}

check().catch(error => { console.error(error); process.exitCode = 1 })
