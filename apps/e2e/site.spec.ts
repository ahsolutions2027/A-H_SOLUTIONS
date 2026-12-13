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

test('mobile announcement close control fits inside the banner and dismisses it',async({page})=>{
  test.skip(page.viewportSize()!.width>767,'Mobile announcement layout');
  await page.goto('/');
  const banner=page.locator('#top-banner');
  const close=banner.getByRole('button',{name:'Dismiss announcement'});
  await expect(close).toBeVisible();
  const button=await close.boundingBox();
  const bar=await banner.boundingBox();
  expect(button!.width).toBeGreaterThanOrEqual(44);
  expect(button!.height).toBeGreaterThanOrEqual(44);
  expect(button!.y).toBeGreaterThanOrEqual(bar!.y);
  expect(button!.y+button!.height).toBeLessThanOrEqual(bar!.y+bar!.height);
  await close.click();
  await expect(banner).toBeHidden();
});

test('reduced-motion mobile navigation supports keyboard dismissal and skipping',async({page})=>{
  test.skip(page.viewportSize()!.width>=1024,'Mobile navigation layout');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const skip=page.getByRole('link',{name:'Skip to content'});
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#fx-main')).toBeFocused();
  const menu=page.getByRole('button',{name:'Toggle Menu'});
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded','true');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded','false');
  await expect(menu).toBeFocused();
  const sheet=page.locator('#v6-mobile-menu');
  await expect(sheet).toBeHidden();
  await menu.click();
  await sheet.getByRole('link').last().focus();
  await page.keyboard.press('Tab');
  await expect(sheet).toBeHidden();
  await expect(menu).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('html')).not.toHaveClass(/fx-menu-open/);
});

test('legal tabs preserve rendered copy and announce which panel is selected',async({page})=>{
  await page.goto('/legal');
  const privacy=page.getByRole('button',{name:'Privacy Policy'});
  const terms=page.getByRole('button',{name:'Terms of Service'});
  const panel=page.locator('#legal-privacy');
  await panel.getByRole('paragraph').first().evaluate(element=>{element.textContent='Published privacy copy.'});
  await terms.click();
  await expect(terms).toHaveAttribute('aria-pressed','true');
  await expect(panel).toBeHidden();
  await expect(page.locator('#legal-terms')).toBeVisible();
  await privacy.click();
  await expect(privacy).toHaveAttribute('aria-pressed','true');
  await expect(terms).toHaveAttribute('aria-pressed','false');
  await expect(panel.getByText('Published privacy copy.')).toBeVisible();
});

test('announcement opens the walkthrough inquiry with reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const banner=page.locator('#top-banner');
  await expect(banner).not.toHaveClass(/fx-ticker-on/);
  const link=banner.getByRole('link',{name:'Book a live walkthrough.'});
  await expect(link).toBeInViewport();
  await link.click();
  await expect(page).toHaveURL(/\/contact\?inquiry=walkthrough$/);
  await expect(page.getByRole('button',{name:'Book Hub Walkthrough'})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#q-type')).toHaveValue('Book Hub Walkthrough');
  await page.goto('/contact?inquiry=unknown');
  await expect(page.getByRole('button',{name:'Request Pod Quote'})).toHaveAttribute('aria-pressed','true');
});

test('the phone announcement scrolls and keeps the walkthrough keyboard accessible',async({page})=>{
  test.skip(page.viewportSize()!.width>767,'Phone announcement layout');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const banner=page.locator('#top-banner');
  const track=banner.locator('.fx-track');
  await expect(track).toHaveCSS('animation-name','fx-marquee');
  const first=await track.evaluate(element=>getComputedStyle(element).transform);
  await expect.poll(()=>track.evaluate(element=>getComputedStyle(element).transform)).not.toBe(first);
  const link=banner.getByRole('link',{name:'Book a live walkthrough.'});
  await expect(link).toHaveCount(1);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport({ratio:1});
  await expect(track).toHaveCSS('animation-name','none');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/contact\?inquiry=walkthrough$/);
});

test('compact Contact dropdowns open below each field and update the quote form',async({page})=>{
  test.skip(page.viewportSize()!.width>1023,'Compact quote form');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/contact');
  for(const field of ['q-practice','q-seats','q-timeline','q-model']){
    const select=page.locator('#'+field);
    const toggle=page.locator('#'+field+'-toggle');
    const list=page.locator('#'+field+'-options');
    await expect(select).toBeHidden();
    await expect(toggle).toHaveCSS('font-size','14px');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded','true');
    const triggerBox=(await toggle.boundingBox())!;
    const listBox=(await list.boundingBox())!;
    expect(listBox.y).toBeGreaterThanOrEqual(triggerBox.y+triggerBox.height);
    expect(listBox.y-triggerBox.y-triggerBox.height).toBeLessThan(12);
    expect(listBox.x).toBeCloseTo(triggerBox.x,1);
    expect(listBox.width).toBeCloseTo(triggerBox.width,1);
    const next=await list.getByRole('button').nth(1).textContent();
    await toggle.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(select).toHaveValue(next!);
    await expect(toggle).toContainText(next!);
    await expect(toggle).toBeFocused();
    await expect(list).toBeHidden();
    await toggle.click();
    await page.keyboard.press('Escape');
    await expect(list).toBeHidden();
    await expect(toggle).toBeFocused();
  }
});

test('shared legal links open their named panels',async({page})=>{
  await page.goto('/terms');
  await expect(page.getByRole('button',{name:'Terms of Service'})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#legal-terms')).toBeVisible();
  await expect(page.locator('#legal-privacy')).toBeHidden();
  await page.goto('/privacy');
  await expect(page.getByRole('button',{name:'Privacy Policy'})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#legal-privacy')).toBeVisible();
});

test('homepage practice selector stays aligned and switches the overview',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const selector=page.getByRole('group',{name:'Practice'});
  const buttons=selector.getByRole('button');
  await expect(buttons).toHaveCount(3);
  const toolbar=await selector.evaluate(group=>{
    const control=group.getBoundingClientRect();
    const title=document.querySelector('#dash-title')!.getBoundingClientRect();
    return {compact:matchMedia('(min-width: 1024px) and (pointer: fine)').matches,
      beside:control.left>=title.right,below:control.top>=title.bottom};
  });
  expect(toolbar.compact?toolbar.beside:toolbar.below).toBe(true);
  const controls=await buttons.evaluateAll(elements=>elements.map(element=>{
    const button=element.getBoundingClientRect();
    const label=document.createRange();
    label.selectNodeContents(element);
    const text=label.getBoundingClientRect();
    return {top:button.top,width:button.width,height:button.height,
      fits:text.left>=button.left&&text.right<=button.right,lines:label.getClientRects().length};
  }));
  expect(new Set(controls.map(control=>control.top)).size).toBe(1);
  expect(Math.max(...controls.map(control=>control.width))-Math.min(...controls.map(control=>control.width))).toBeLessThan(1);
  for(const control of controls){
    expect(control.height).toBeGreaterThanOrEqual(toolbar.compact?32:44);
    expect(control.fits).toBe(true);
    expect(control.lines).toBe(1);
  }
  const fintech=selector.getByRole('button',{name:'Fintech'});
  const bpo=selector.getByRole('button',{name:'BPO'});
  const bfsi=selector.getByRole('button',{name:'BFSI'});
  await expect(fintech).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-practice-summary="fintech"] dd')).toHaveText(['3.2×','99.4%','14d']);
  await bpo.click();
  await expect(bpo).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-practice-title="voice"]')).toBeVisible();
  await expect(page.locator('[data-practice-summary="voice"] dd')).toHaveText(['+34%','98.4%','14d']);
  await bfsi.focus();
  await page.keyboard.press('Space');
  await expect(bfsi).toHaveAttribute('aria-pressed','true');
  await expect(bpo).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('[data-practice-summary="bfsi"] dd')).toHaveText(['-42%','100%','21d']);
  await expect(page.locator('[data-practice-summary="fintech"]')).toBeHidden();
});

test('homepage capsule photos rise, support manual advance and respect reduced motion',async({page,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.addInitScript(()=>{
    const entrances=new WeakSet<Element>();
    Object.assign(window,{heroEntrances:entrances});
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(frames,options){
      if(Array.isArray(frames)&&frames[0]?.transform==='translateY(100%)')entrances.add(this);
      return animate.call(this,frames,options);
    };
  });
  await page.goto('/');
  const cards=page.locator('[data-hero-carousel]');
  await expect(cards).toHaveCount(2);
  await expect(cards.locator('img[data-hero-photo]')).toHaveCount(6);
  const left=cards.first(),right=cards.last();
  await left.scrollIntoViewIfNeeded();
  const next=left.getByRole('button',{name:'Next Merchant Onboarding image'});
  await expect(next).toBeVisible();
  await expect.poll(()=>cards.locator('img').evaluateAll(images=>images.every(img=>(img as HTMLImageElement).naturalWidth>0))).toBe(true);
  await expect(left).toHaveAttribute('data-hero-slide','1',{timeout:10000});
  await expect(right).toHaveAttribute('data-hero-slide','1');
  const incoming=left.locator('[data-hero-photo]').nth(1);
  const slidUp=()=>incoming.evaluate(img=>(window as unknown as {heroEntrances:WeakSet<Element>}).heroEntrances.has(img));
  await expect.poll(slidUp).toBe(true);
  await next.click();
  await expect(left).toHaveAttribute('data-hero-slide','2');
  await expect(left.locator('[data-hero-active]')).toHaveAttribute('src',/fintech-full-team/);
  await expect(right).toHaveAttribute('data-hero-slide','2',{timeout:10000});
  await expect(right.locator('[data-hero-active]')).toHaveAttribute('src',/telecom-full-team/);
  await expect(right).toHaveAttribute('data-hero-slide','0',{timeout:10000});
  await expect(left).toHaveAttribute('data-hero-slide','2');
  await next.click();
  await expect(left).toHaveAttribute('data-hero-slide','0');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await expect(next).toBeVisible();
  await expect(page.locator('[data-hero-slide]')).toHaveCount(0);
  await next.click();
  await expect(left).toHaveAttribute('data-hero-slide','1');
  expect(await slidUp()).toBe(false);
});
