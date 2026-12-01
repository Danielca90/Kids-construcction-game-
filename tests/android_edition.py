"""Run against the Android HTML served at FICHITAS_TEST_BASE."""
import asyncio
from playwright.async_api import async_playwright, expect
from h import start


async def main():
    async with async_playwright() as playwright:
        browser, _, page, errors = await start(playwright, 'iphone')
        await expect(page.locator('html')).to_have_attribute('data-edition', 'android')
        await expect(page.locator('#diffs .diff')).to_have_count(7)
        await expect(page.locator('#modes > :visible')).to_have_count(1)
        await expect(page.locator('#goFree')).to_be_visible()
        assert await page.evaluate('FIGS.every(f => !f.set && !f.custom)')
        await page.tap('#gear')
        await page.locator('#parents summary').click()
        await expect(page.get_by_text('Fichitas guarda las construcciones', exact=False)).to_be_visible()
        await page.tap('#pEnglish')
        assert await page.evaluate('gameBack()')
        assert not await page.evaluate('gameBack()')
        await page.reload()
        assert await page.evaluate('save.noEnglish')
        await page.locator('#diffs .diff').first.tap()
        await page.locator('#levels .card').first.tap()
        assert await page.evaluate('gameBack()')
        await expect(page.locator('#menu')).to_be_visible()
        assert await page.evaluate('gameBack()')
        await page.tap('#goFree')
        assert await page.evaluate('gameBack()')
        await expect(page.locator('#home')).to_be_visible()
        await page.evaluate("save.unlockAll = true; renderHome()")
        counts = []
        for level in range(1, 8):
            await page.tap(f'#diffs .diff[data-n="{level}"]')
            cards = page.locator('#levels .card')
            await expect(cards.first).to_be_visible()
            counts.append(await cards.count())
            await cards.first.tap()
            await expect(page.locator('#game')).to_be_visible()
            assert await page.evaluate('fig().lvl') == level
            assert await page.evaluate('gameBack()')
            assert await page.evaluate('gameBack()')
        print('Modelos por nivel:', counts)
        assert not errors, errors
        print('PASS Android edition, settings persistence, privacy and back navigation')
        await browser.close()


if __name__ == '__main__':
    asyncio.run(main())
