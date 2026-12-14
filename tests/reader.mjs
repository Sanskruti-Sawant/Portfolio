import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const origin = process.env.TEST_URL || 'http://127.0.0.1:8765';
const page = await browser.newPage();
page.setDefaultTimeout(7500);
page.on('pageerror', error => console.log('Browser error',error.message));
let failures=0;
for(const slug of ['agronova','repoatlas','syncup']) {
  const url = origin+'/projects/'+slug+'/';
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(url);
  await page.waitForSelector('.spread');
  await page.evaluate(()=>document.fonts.ready);
  for (const [width,height] of [[1440,900],[1280,720],[801,900],[768,1024],[390,844],[375,810],[360,800],[350,740],[320,640]]) {
    await page.setViewportSize({width,height});
    await page.locator('.chapters a').first().click();
    const ratios=[];
    for(const id of ['problem','how-it-works','contribution']) {
      if(id!=='problem') await page.keyboard.press('ArrowRight');
      await page.waitForSelector('#'+id);
      const m=await page.evaluate(()=>{
        const box=s=>document.querySelector(s).getBoundingClientRect();
        const c=box('.spread .chapter:not([hidden]) .copy');
        const t=document.querySelector('.leaf');
        const over=[...document.querySelectorAll('.spread,.chapter:not([hidden]) .copy,.plate,.reader-wrap,.turns')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className);
        return {ratio:+(c.height/c.width).toFixed(3),w:c.width,h:c.height, over,turnH:t.offsetHeight,turnW:t.offsetWidth};
      });
      ratios.push(m.ratio);
      if(m.over.length || m.ratio < 1.41 || Math.abs(m.h-m.turnH)>1 || Math.abs(m.w-m.turnW)>1 || (width>=320 && m.ratio>1.42)) {
        failures++; console.log('Check',slug,width,id,m);
      }
      if(slug==='agronova' && width===320 && id==='how-it-works') {
        await page.waitForTimeout(880);
        const shot=await page.locator('.spread').screenshot({type:'jpeg', quality:55});
        const data=shot.toString('base64');
        for(let j=0;j<data.length;j+=5000) console.log('IMG_'+width+':'+data.slice(j,j+5000));
      }
    }
    console.log('Ratios',slug,width,ratios);
    await page.locator('.turns button').first().click();
    await page.waitForSelector('#how-it-works');
    await page.locator('.turns button').last().click();
    await page.waitForSelector('#contribution');
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.continuous .chapter:visible').count(),3);
  console.log('Reduced motion passed',slug);
}
await browser.close();
assert.equal(failures,0);
