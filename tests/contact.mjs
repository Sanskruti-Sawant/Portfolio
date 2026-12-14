import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const page=await browser.newPage({permissions:['clipboard-read','clipboard-write']});
const origin='http://127.0.0.1:8765';
const email='sanskrutisawant214@gmail.com';
const demo='https://repoatlas-sxnw.onrender.com/';
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error') console.log('Browser:',m.text().slice(0,200))});
page.setDefaultTimeout(7500);
async function screenshot(selector,w){
  let loc=page.locator(selector);
  await loc.scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  const data=(await loc.screenshot({type:'jpeg',quality:55})).toString('base64');
  for(let j=0;j<data.length;j+=5000)console.log('IMG_'+w+':'+data.slice(j,j+5000));
}
for(const [width,height] of [[1150,830],[390,844],[320,700]]){
  await page.setViewportSize({width,height});
  for(const route of ['/','/projects/repoatlas/','/projects/agronova/','/projects/syncup/']){
    await page.goto(origin+route);
    await page.evaluate(()=>document.fonts.ready);
    if(route!='/')await page.waitForSelector('.spread');
    const hasDemo=route==='/' || route.includes('repoatlas');
    assert.equal(await page.locator('a.demo').count(),hasDemo?1:0);
    if(hasDemo) {
      assert.equal(await page.locator('a.demo').getAttribute('href'),demo);
      assert.equal(await page.locator('a.demo').getAttribute('target'),'_blank');
      assert.ok(await page.locator('a.demo').isVisible());
      assert.equal(await page.locator('a[href="https://github.com/Sanskruti-Sawant/repoatlas"]').count(),1);
    }
    const anchors=page.locator('a[href^="mailto:"]');
    assert.ok(await anchors.count()>0);
    for(const a of await anchors.all()){
      if(!await a.isVisible())continue;
      const url = page.url();
      await a.click();
      const sheet=page.locator('dialog[open]');
      assert.equal(await sheet.locator('h2').innerText(),email);
      if(width===390 && route==='/' && await a.getAttribute('aria-label')==='Email' && (await a.evaluate(x=>!!x.closest('header'))))await screenshot('dialog',390);
      await sheet.locator('button.copy-address').click();
      await page.waitForSelector('.notice:not(:empty)');
      assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),email);
      if(route!=='/') { await page.keyboard.press('ArrowRight'); assert.ok(await page.locator('#problem').isVisible()); }
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog',{state:'detached'});
      assert.equal(page.url(),url);
    }
    if(route==='/'){
      assert.equal(await page.locator('#skills').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(54, 13, 22)');
      if(width===1150)await screenshot('.catalogue',1150);
      if(width===390)await screenshot('#repoatlas .resources',391);
    }
    if(route!=='/') {
      await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.leaf')).opacity)===0);
      if(route.includes('repoatlas') && width<500) await screenshot('.topline',width+5);
    }
    const over=await page.evaluate(()=>[...document.querySelectorAll('.topline,.reader-wrap,.resources,.skills-copy,body')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className));
    console.log('Tested',width,route,'overflow:',over);
    if(over.length)console.log('Geometry', await page.evaluate(()=>[...document.querySelectorAll('.reader-wrap,.reader-wrap>*')].map(x=>[x.className,x.clientWidth,x.scrollWidth])));
    assert.deepEqual(over,[]);
  }
}
await browser.close();
console.log('Errors:',errors);
assert.deepEqual(errors,[]);
