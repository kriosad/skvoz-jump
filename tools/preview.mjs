// Render the share card and home screen icon from the game's own vector art.
import { chromium } from 'playwright-core'
import { serve } from './serve.mjs'
import { root } from './build.mjs'
import path from 'node:path'

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
const { server, url } = await serve()
const dest = name => path.join(root, 'assets', 'Preview', name + '.png')
try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
    await page.goto(url)
    await page.setContent(`<!doctype html><base href="${url}"><link rel="stylesheet" href="style.css">
        <style>
            article { position:relative; width:1100px; height:524px; background-color:#fffae9;
                background-image:linear-gradient(to right,#aacbd6a1 1px,transparent 1px),
                    linear-gradient(#aacbd6a1 1px,transparent 1px);
                background-size:24px 24px; box-shadow:3px 8px #cdc4af,5px 14px #fff8df,4px 21px 38px #14172e99;
                transform:rotate(-2deg); border-radius:4px 12px 12px 4px }
            article::before { content:""; position:absolute; inset:0 auto 0 82px; border-left:3px solid #ff7b8080 }
            article::after { content:""; position:absolute; inset:0 auto 0 -29px; width:68px;
                background:url(assets/ink/spiral.svg) left top/100% 12.5% repeat-y }
            img, div { position:absolute }
            .title { width:610px; left:76px; top:78px; transform:rotate(-5deg) }
            .royal { left:112px; top:-11px; width:133px; transform:rotate(-20deg) }
            .motion { width:520px; right:-10px; top:49px }
            .man { width:246px; right:110px; top:34px; transform:rotate(9deg) }
            .jump { width:186px; right:150px; bottom:37px }
            .motto { font:39px Russo; color:#2a549f; left:156px; top:421px; transform:rotate(-3deg) }
            .auf { font-size:38px; right:1.6%; top:8%; -webkit-text-stroke-width:8px }
        </style>
        <article>
            <img class="royal" src="assets/ink/crown.svg">
            <img class="motion" src="assets/ink/motion.svg">
            <img class="title" src="assets/ink/logo.svg">
            <div class="motto">ВЫШЕ НЕВАЛЯШЕК!</div>
            <img class="man" src="assets/Skvoz/player-ink.webp">
            <img class="jump" src="assets/ink/green.svg">
            <div class="auf">АУФ!</div>
        </article>`)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({path: dest('cover')})
    await page.setViewportSize({width:180, height:180})
    await page.setContent(`<body style="margin:0;background:#ffda26"><img src="${url}assets/ink/favicon.svg" width="180">`)
    await page.screenshot({path: dest('touch')})
    // A close-up of the actual art, before the game fades background ink.
    await page.setViewportSize({width:1100, height:370})
    await page.setContent(`<!doctype html><base href="${url}"><style>
        body { margin:0; display:grid; grid-template-columns:repeat(5,1fr);
            grid-template-rows:repeat(2,185px); place-items:center;
            background:linear-gradient(to right,#aacbd675 1px,transparent 1px),
                linear-gradient(#aacbd675 1px,transparent 1px),#fffae9;
            background-size:20px 20px }
        img { width:80%; height:78%; object-fit:contain; transform:rotate(-7deg) }
        img:nth-child(even) { transform:rotate(7deg) }
        img:first-child { width:96%; height:94%; grid-area:1/3/3/4 }
    </style>
    <img src="assets/Skvoz/player-ink.webp">
    <img src="assets/ink/limo.svg">
    <img src="assets/ink/folder.svg">
    <img src="assets/ink/courier.svg">
    <img src="assets/ink/tokyo.svg">
    <img src="assets/ink/offline.svg">
    <img src="assets/ink/wolf.svg">
    <img src="assets/Skvoz/doll-ink.webp">
    <img src="assets/ink/stamp.svg">`)
    await page.evaluate(() => Promise.all(Array.from(document.images, image => image.decode())))
    await page.screenshot({path: dest('stickers')})
} finally {
    await browser.close()
    server.close()
}
