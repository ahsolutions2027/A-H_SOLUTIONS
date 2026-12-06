import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages=['/','/services','/projects','/about','/careers','/contact','/legal','/services/payments','/services/telecalling','/services/banking','/services/government','/projects/kyc-pod-case-study','/projects/merchant-expansion','/projects/broadband-reactivation','/projects/credit-card-acquisition','/projects/election-outreach'];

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

test('service detail page is accessible and links back to the practice list',async({page})=>{
  await page.goto('/services/banking');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2500);
  await expect(page.getByRole('heading',{level:1})).toContainText('Banking');
  const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).disableRules(['color-contrast']).analyze();
  expect(results.violations).toEqual([]);
  await page.locator('footer a[href="/services"]').click();
  await expect(page).toHaveURL(/\/services$/);
});

test('unknown address shows the branded 404',async({page})=>{
  const response=await page.goto('/this-page-does-not-exist');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading',{level:1})).toContainText('isn');
});

test('a job page, when one is published, shows details and a working application form',async({page})=>{
  await page.goto('/careers');
  const link=page.locator('a[href^="/careers/"]').first();
  test.skip(await link.count()===0,'No published roles to test against');
  await link.click();
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
  await expect(page.locator('#apply')).toBeAttached();
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const form=page.locator('#fx-apply');
  if(await form.count()){
    await page.locator('#fx-submit').click();
    await expect(page.locator('.fx-field.invalid').first()).toBeVisible();
  }
});
