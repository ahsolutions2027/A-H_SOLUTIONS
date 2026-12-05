import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages=['/','/services','/projects','/about','/careers','/contact','/legal'];

for(const path of pages){
  test('page '+path+' fits the screen with working navigation',async({page})=>{
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading',{level:1}).first()).toBeVisible();
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
    expect(overflow,'page scrolls sideways').toBeLessThanOrEqual(0);
    const menu=page.locator('#v6-menu-btn');
    if(await menu.isVisible()){
      const right=await menu.evaluate(element=>element.getBoundingClientRect().right);
      expect(right,'menu button is cut off').toBeLessThanOrEqual(page.viewportSize()!.width);
      await menu.click();
      await expect(page.locator('#v6-mobile-menu')).toBeVisible();
    }
  });
}

test('homepage is accessible once the motion layer has settled',async({page})=>{
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2500);
  const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).disableRules(['color-contrast']).analyze();
  expect(results.violations).toEqual([]);
});

test('careers page is reachable from the homepage',async({page})=>{
  await page.goto('/');
  await page.getByRole('link',{name:'Explore Open Roles'}).click();
  await expect(page).toHaveURL(/\/careers$/);
  await expect(page.getByRole('heading',{level:1})).toContainText('Career');
});
