const assert = require('node:assert/strict');
const fs = require('node:fs');
const { files, languages } = require('./profile-sync.cjs');
const { chromium } = require('playwright');
const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const base = process.env.GITHUB_REPOSITORY;
const pr = event.pull_request;
const repo = pr ? pr.head.repo.full_name : base;
const sha = pr ? pr.head.sha : process.env.GITHUB_SHA;
const published = !pr && process.env.GITHUB_REF === 'refs/heads/main';
assert.match(repo, /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/);
assert.match(sha, /^[a-f0-9]{40}$/);
if (pr) {
  assert.match(pr.body || '', /\b(?:closes?|fix(?:es)?|resolves?)\s+#\d+/i,
    'PR description must link its issue, e.g. Closes #12');
}
const profile = 'https://github.com/' + base.split('/')[0];
const blob = (ref, file) => 'https://github.com/' + repo + '/blob/' + ref + '/' + file;
const targetURL = (index, live) => live && index === 0 ? profile : blob(live ? 'main' : sha, files[index]);

function rgb(value) {
  if (value.startsWith('#')) {
    const h = value.length === 4 ? value.slice(1).split('').map(x=>x+x).join('') : value.slice(1);
    return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
  }
  return (value.match(/[\d.]+/g) || []).slice(0,3).map(Number);
}
function lum(v) {
  return rgb(v).map(x => x/255).map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
}
function contrast(fg,bg) {
  const a=lum(fg), b=lum(bg);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
async function open(page,url) {
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  assert.equal(response.status(),200,'Unable to open '+url);
  await page.locator('.markdown-body').first().waitFor({state:'visible',timeout:20000});
}
async function snapshot(page) {
  return page.locator('.markdown-body').first().evaluate(a=>{
    const rect=a.getBoundingClientRect();
    const content=[...a.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,code,blockquote')];
    const links=[...a.querySelectorAll('a')].filter(x=>x.textContent.trim());
    const background=getComputedStyle(document.documentElement).getPropertyValue('--bgColor-default').trim();
    return {
      active:a.querySelector('p strong')?.textContent,
      outsideViewport:rect.left < -1 || rect.right > innerWidth+1,
      text:a.innerText.replace(/\s+/g,' ').trim(),
      signature:content.map(e=>[e.tagName,e.textContent.replace(/\s+/g,' ').trim()]),
      links:links.map(e=>({text:e.textContent.trim(),href:e.getAttribute('href'),url:e.href,color:getComputedStyle(e).color})),
      width:innerWidth,articleWidth:a.clientWidth,scrollWidth:a.scrollWidth,
      theme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light',
      background,color:getComputedStyle(a).color,
      images:a.querySelectorAll('img').length,
      overflow:content.filter(e=>[...e.getClientRects()].some(b=>b.left<rect.left-1||b.right>rect.right+1)).map(e=>e.textContent),
      contributionAnchor:!!document.getElementById('js-contribution-activity')
    };
  });
}
const sameContent=(a,b)=>JSON.stringify(a.signature)===JSON.stringify(b.signature)
  && JSON.stringify(a.links.map(x=>x.text))===JSON.stringify(b.links.map(x=>x.text))
  && JSON.stringify(a.links.slice(2).map(x=>x.url))===JSON.stringify(b.links.slice(2).map(x=>x.url));
async function checkGithubLinks(links) {
  const urls=new Set();
  for(const link of links) {
    assert.ok(link.href && link.href.trim(),'Empty link: '+link.text);
    const u=new URL(link.url);
    assert.ok(['https:','mailto:'].includes(u.protocol),'Unsupported link scheme: '+link.url);
    if(u.hostname==='github.com' && u.protocol==='https:') {
      u.hash=''; urls.add(u.toString());
    }
  }
  for(const url of urls) {
    const res=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'profile-readme-validation'}});
    assert.ok(res.status<400,'GitHub link failed: '+res.status+' '+url);
    await res.body?.cancel();
  }
}

function checkNavigation(view, active, live) {
  assert.equal(view.active, languages[active], 'Wrong active language');
  const routes = languages.flatMap((name, index) => index === active ? [] : [
    [name, index === 0 ? profile : targetURL(index, live)]
  ]);
  assert.deepEqual(view.links.slice(0, routes.length).map(link => [link.text, link.url]), routes,
    'Language selector does not point to the other two versions');
}

async function checkLayout(page, expected, index, theme, width) {
  await page.setViewportSize({width, height:900});
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const view = await snapshot(page);
  assert.equal(view.width, width);
  assert.equal(view.theme, theme);
  assert.ok(theme === 'dark' ? lum(view.background) < .1 : lum(view.background) > .8, 'Incorrect theme palette');
  assert.ok(sameContent(view, expected), 'Rendered README differs from ' + files[index] + ' at ' + sha);
  checkNavigation(view, index, published);
  assert.equal(view.images, 0, 'Image policy violated');
  assert.equal(view.outsideViewport, false, 'README outside viewport');
  assert.ok(view.scrollWidth <= view.articleWidth + 1, 'README horizontal overflow');
  assert.deepEqual(view.overflow, [], 'Clipped README elements');
  const bodyContrast = contrast(view.color, view.background);
  assert.ok(bodyContrast >= 4.5, 'Text contrast below 4.5:1');
  for (const link of view.links) {
    assert.ok(contrast(link.color, view.background) >= 4.5, 'Link contrast below 4.5:1: ' + link.text);
  }
  if (published && index === 0 && expected.links.some(l => l.url.includes('#js-contribution-activity'))) {
    assert.ok(view.contributionAnchor, 'Contribution anchor missing');
  }
  console.log(JSON.stringify({
    language:languages[index], mode:theme, width, articleWidth:view.articleWidth,
    scrollWidth:view.scrollWidth, headings:view.signature.filter(([tag]) => /^H[1-6]$/.test(tag)).length,
    labels:view.signature.filter(([tag]) => tag === 'CODE').length, links:view.links.length,
    images:view.images, overflow:view.overflow, bodyContrast,
    minLinkContrast:Math.min(...view.links.map(link => contrast(link.color, view.background))), passed:true
  }));
}

async function checkDocument(page, expected, index, theme, widths) {
  const url = targetURL(index, published);
  await open(page, url);
  if (published) {
    // Allow GitHub's published pages to catch up with the push before comparing.
    for (let attempt = 0; attempt < 4; attempt++) {
      if (sameContent(await snapshot(page), expected)) break;
      if (attempt === 3) throw Error(url + ' does not match merged revision ' + sha);
      await new Promise(resolve => setTimeout(resolve, 5000));
      await open(page, url);
    }
    if (index === 0 && expected.links.some(l => l.url.includes('#js-contribution-activity'))) {
      await page.locator('#js-contribution-activity').waitFor({state:'attached', timeout:20000});
    }
  }
  for (const width of widths) await checkLayout(page, expected, index, theme, width);
}

async function run(browser) {
  const initial = await browser.newPage({viewport:{width:1366,height:900}, colorScheme:'light'});
  const expected = [];
  for (const [index, file] of files.entries()) {
    await open(initial, targetURL(index, false));
    const view = await snapshot(initial);
    assert.ok(view.text.length > 30, file + ' content missing');
    assert.ok(view.signature.some(([tag]) => tag === 'H1'), file + ' requires a heading');
    assert.equal(view.images, 0, 'Profile stability policy: no image widgets');
    checkNavigation(view, index, false);
    expected.push(view);
    console.log('Testing ' + targetURL(index, published) + ' against immutable revision ' + sha);
  }
  await initial.close();
  await checkGithubLinks(expected.flatMap(view => view.links));

  let passed = 0;
  for (const theme of ['light','dark']) {
    for (const mobile of [true,false]) {
      const widths = mobile ? [320,375,390,414] : [768,1366];
      const ctx = await browser.newContext({
        viewport:{width:widths[0],height:900}, colorScheme:theme,
        isMobile:mobile, hasTouch:mobile, deviceScaleFactor:1
      });
      try {
        const page = await ctx.newPage();
        for (const [index, view] of expected.entries()) {
          await page.setViewportSize({width:widths[0], height:900});
          await checkDocument(page, view, index, theme, widths);
          passed += widths.length;
        }
      } finally { await ctx.close(); }
    }
  }
  assert.equal(passed, 36);
  console.log('PASS: 36/36 responsive and theme checks for ' + sha);
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
