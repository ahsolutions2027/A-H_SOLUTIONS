import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('candidate path is accessible from the homepage',async({page})=>{
 await page.goto('/');
 const tab=page.getByRole('tab',{name:'For candidates'});
 await tab.click();
 await expect(tab).toHaveAttribute('aria-selected','true');
 await page.getByRole('link',{name:'Browse openings'}).click();
 await expect(page.getByRole('heading',{level:1})).toHaveText('Find your next role.');
 const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
 expect(results.violations).toEqual([]);
});
