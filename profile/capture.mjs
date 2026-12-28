import {chromium} from 'playwright-core'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
 await fs.mkdir('profile/previews',{recursive:true})
 for(const [name,scheme,width] of [['dark-desktop','dark',1440],['light-desktop','light',1440],['mobile','dark',390]]){
  const page=await browser.newPage({viewport:{width,height:950},colorScheme:scheme,reducedMotion:'reduce'})
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'})
  assert.equal(await page.locator('article img').count(),36)
  const destinations=await page.locator('article a:has(img)').evaluateAll(links=>links.map(a=>[a.href,a.querySelector('img').alt]))
  // Check the actual GitHub-rendered anchors, including the image hit targets.
  const rendered=await fs.readFile('profile/data/github-rendered.html','utf8')
  await page.locator('article').evaluate((article,html)=>article.innerHTML=html,rendered)
  for(const [href,alt] of destinations){
   assert(await page.locator('article img').evaluateAll((images,[url,label])=>images.some(i=>i.alt===label&&i.closest('a')?.href===url),[href,alt]))
  }
  await page.reload({waitUntil:'networkidle'})
  assert(await page.locator('img').evaluateAll(images=>images.every(i=>i.complete&&i.naturalWidth)))
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  for(const image of await page.locator('article img').all()){
   await image.scrollIntoViewIfNeeded()
   await page.waitForTimeout(80)
  }
  await page.evaluate(()=>window.scrollTo(0,0))
  await page.setViewportSize({width,height:await page.locator('body').evaluate(el=>el.scrollHeight)})
  await page.waitForTimeout(450)
  await page.screenshot({path:'profile/previews/'+name+'.png',fullPage:true})
  await page.close()
 }
 const page=await browser.newPage({viewport:{width:1280,height:420}})
 for(const file of await fs.readdir('profile/cards')){
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('http://127.0.0.1:4173/profile/cards/'+file)
  await page.evaluate(()=>document.fonts.ready)
  assert(await page.evaluate(()=>document.fonts.check('20px JB')),file)
  assert(await page.evaluate(()=>document.getAnimations().length>0),file)
  await page.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await page.evaluate(()=>document.getAnimations().length),0,file)
 }
 await sharp('profile/previews/dark-desktop.png').resize(900).png().toFile('profile/data/contact-sheet.png')
} finally {await browser.close()}
