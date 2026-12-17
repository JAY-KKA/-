// 카드뉴스 인스타용 이미지 만들기
// 사용: node render.mjs <하루치.json> <결과폴더>
// 결과: 01.png ~ 10.png (1080×1350, 인스타 세로형), caption.txt, index.html(휴대폰에서 보는 페이지)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const [src, outArg] = process.argv.slice(2);
if (!src || !outArg) { console.error('사용: node render.mjs <하루치.json> <결과폴더>'); process.exit(1); }
const day = JSON.parse(fs.readFileSync(src, 'utf8'));
const out = path.resolve(outArg);
fs.mkdirSync(out, { recursive: true });
const srcDir = path.dirname(path.resolve(src));

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = day.cards.length;
const tones = { e: '#ffd23f', n: '#ff9a76', k: '#7fd0ff', b: '#9be3a6' };

// 그림 칸: Draw Things 그림(img)이 있으면 그 그림, 없으면 크레용 느낌 바탕에 큰 낱말
const pic = (c, i) => {
  const p = c.pic || {};
  const cut = `<span class="cut">CUT ${String(i + 1).padStart(2, '0')}</span>`;
  // 그림 파일: pic.img 로 적었거나, json 옆에 카드 번호 이름(02.jpg 등)으로 있으면 써요 (맥북 Draw Things가 만든 그림)
  const auto = path.join(srcDir, String(i + 1).padStart(2, '0') + '.jpg');
  const imgPath = p.img ? path.resolve(srcDir, p.img) : auto;
  if (imgPath && fs.existsSync(imgPath)) {
    const b64 = fs.readFileSync(imgPath).toString('base64');
    const type = imgPath.endsWith('.png') ? 'png' : 'jpeg';
    return `<div class="pic"><img src="data:image/${type};base64,${b64}" alt="">${cut}</div>`;
  }
  return `<div class="pic word" style="--t:${tones[c.tone] || tones.e}">
    <svg class="doodle" viewBox="0 0 1080 560" aria-hidden="true">
      <g fill="none" stroke="#161411" stroke-width="5" stroke-linejoin="round" opacity=".55">
        <path d="M120 120l10-24 10 24 24 3-18 16 6 24-22-13-22 13 6-24-18-16z"/>
        <path d="M930 420l8-19 8 19 19 2-14 13 5 19-18-10-18 10 5-19-14-13z"/>
        <path d="M960 110q4 26 30 30q-26 4-30 30q-4-26-30-30q26-4 30-30z"/>
        <path d="M150 440q3 18 21 21q-18 3-21 21q-3-18-21-21q18-3 21-21z"/>
      </g></svg>
    <div class="big">${esc(p.word)}</div>${p.small ? `<div class="small">${esc(p.small)}</div>` : ''}${cut}</div>`;
};

const head = (c, i) => `<div class="meta"><span class="pill" style="background:${tones[c.tone] || tones.e}">${esc(c.tag)}</span><span class="pg">${i + 1}/${n}</span></div>`;
const pts = list => `<ol class="pts">${(list || []).map(p => typeof p === 'string'
  ? `<li>${esc(p)}</li>`
  : `<li>${p.k ? `<span class="k">${esc(p.k)}</span>` : ''}${p.h ? `<strong>${esc(p.h)}</strong>` : ''}${esc(p.t)}</li>`).join('')}</ol>`;
const note = c => c.note ? `<p class="me"><b>${esc(c.note[0])}</b> ${esc(c.note[1])}</p>` : '';
const foot = `<div class="foot">${esc(day.brand || '')}<span>${esc(day.date)}</span></div>`;

const bodies = {
  cover: (c, i) => `${pic(c, i)}<div class="body">${head(c, i)}<h1>${esc(c.title)}</h1><p class="sub">${esc(c.sub)}</p>
    <div class="toc">${(c.toc || []).map(t => `<span style="background:${tones[t[2]] || tones.e}">${esc(t[0])}<small>${esc(t[1])}</small></span>`).join('')}</div></div>`,
  points: (c, i) => `${pic(c, i)}<div class="body">${head(c, i)}<h2>${esc(c.title)}</h2>${pts(c.points)}${note(c)}</div>`,
  english: (c, i) => `<div class="body eb">${head(c, i)}<h2>${esc(c.title)}</h2><div class="eng">${(c.rows || []).map(r => `
    <div class="row"><div class="f"><b>${esc(r.f)}</b>${esc(r.d)}</div>
    <p class="s">${r.s.map(([role, w]) => role ? `<span class="${role[0]}" data-r="${esc(role)}">${esc(w)}</span>` : esc(w)).join(' ').replace(/ ([.,!?])/g, '$1')}</p>
    <p class="ko">${esc(r.ko)}</p></div>`).join('')}</div>${note(c)}</div>`,
  end: (c, i) => `<div class="body">${head(c, i)}<p class="quote">${esc(c.quote)}</p><p class="lbl">오늘 할 일</p>${pts(c.points)}
    <div class="src"><b>출처</b> ${(c.sources || []).map(s => esc(s[0])).join(' · ')}</div></div>`,
};

const css = `
*{box-sizing:border-box;margin:0}
body{background:#ddd;word-break:keep-all;overflow-wrap:break-word;font-family:"Noto Sans KR",sans-serif;color:#161411}
.card{width:1080px;height:1350px;background:#fdf3dc;display:flex;flex-direction:column;overflow:hidden;position:relative}
.pic{position:relative;height:560px;flex:none;border-bottom:6px solid #161411;background:#fbefcf;overflow:hidden}
.pic img{width:100%;height:100%;object-fit:cover;display:block}
.word{background:var(--t);display:grid;place-content:center;text-align:center}
.word::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(-28deg,rgba(255,255,255,.22) 0 6px,transparent 6px 15px)}
.doodle{position:absolute;inset:0;width:100%;height:100%}
.big{position:relative;font:400 190px/1 "Black Han Sans",sans-serif;letter-spacing:-2px;text-shadow:8px 8px 0 rgba(255,255,255,.65)}
.small{position:relative;margin-top:18px;font:700 40px "Noto Sans KR",sans-serif}
.cut{position:absolute;top:30px;left:30px;background:#161411;color:#fff;font:400 34px "Black Han Sans",sans-serif;padding:10px 26px;border-radius:999px}
.body{flex:1;padding:40px 56px 70px;display:flex;flex-direction:column;gap:24px}
.meta{display:flex;justify-content:space-between;align-items:center}
.pill{border:5px solid #161411;border-radius:999px;padding:6px 26px;font:400 34px "Black Han Sans",sans-serif}
.pg{font:400 38px "Black Han Sans",sans-serif}
h1,h2,.quote{font-family:"Black Han Sans",sans-serif;font-weight:400;line-height:1.16}
h1{font-size:80px}h2{font-size:66px}
.sub{font-size:32px;color:#5b544a}
ol.pts{list-style:none;padding:0;display:grid;gap:16px;counter-reset:n}
.pts li{counter-increment:n;background:#fff3c4;border-radius:26px;padding:22px 28px 22px 96px;position:relative;font-size:34px;line-height:1.45}
.pts li::before{content:counter(n);position:absolute;left:26px;top:24px;width:48px;height:48px;border-radius:50%;background:#161411;color:#fff;display:grid;place-items:center;font:400 28px "Black Han Sans",sans-serif}
.pts .k{display:block;font-size:26px;font-weight:700;color:#5b544a}
.pts strong{display:block;font-size:38px;line-height:1.3}
.me{background:#e3f4ff;border:4px dashed #3aa0e0;border-radius:26px;padding:20px 26px;font-size:32px;line-height:1.45}
.me b{color:#1d78b8}
.toc{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:auto}
.toc span{border:5px solid #161411;border-radius:26px;padding:16px 24px;font:400 38px "Black Han Sans",sans-serif;box-shadow:7px 7px 0 #161411}
.toc small{display:block;font:500 26px "Noto Sans KR",sans-serif}
.eng{display:grid;gap:10px}
.eb{gap:18px;padding-top:34px}
.row{background:#fff3c4;border-radius:22px;padding:6px 24px 8px}
.row .f{font-size:24px;color:#5b544a;font-weight:700;display:flex;gap:14px;align-items:baseline}
.row .f b{font:400 30px "Black Han Sans",sans-serif;color:#161411}
.row .s{font-size:31px;font-weight:700;line-height:1.8;padding-top:6px}
.row .s span{border-bottom:5px solid;position:relative;white-space:nowrap}
.row .s span::after{content:attr(data-r);position:absolute;left:50%;top:-.95em;transform:translateX(-50%);font:900 18px/1.4 "Noto Sans KR",sans-serif;padding:0 8px;border-radius:8px;color:#fff;white-space:nowrap}
.S{border-color:#3d8ef0}.S::after{background:#3d8ef0}.V{border-color:#ef5350}.V::after{background:#ef5350}
.O{border-color:#2fa86a}.O::after{background:#2fa86a}.C{border-color:#9b6cf0}.C::after{background:#9b6cf0}
.row .ko{font-size:25px;color:#5b544a}
.quote{font-size:64px;background:#ffd23f;border:6px solid #161411;border-radius:30px;padding:36px 40px;box-shadow:10px 10px 0 #161411}
.lbl{font:400 42px "Black Han Sans",sans-serif;margin-top:10px}
.src{margin-top:auto;font-size:24px;color:#5b544a}
.foot{position:absolute;right:56px;bottom:24px;font-size:22px;color:#8a8070;display:flex;gap:16px}
`;

const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Noto+Sans+KR:wght@400;500;700;900&display=block" rel="stylesheet">
<style>${css}</style></head><body>
${day.cards.map((c, i) => `<section class="card">${bodies[c.kind](c, i)}${foot}</section>`).join('\n')}
</body></html>`;
fs.writeFileSync(path.join(out, 'cards.html'), html);

// 컴퓨터에 미리 깔린 Playwright(웹페이지를 사진으로 찍는 도구)를 불러와요
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
await page.goto('file://' + path.join(out, 'cards.html'), { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const cards = await page.$$('.card');
const files = [];
for (let i = 0; i < cards.length; i++) {
  // 글이 넘쳐서 잘리는 카드가 있으면 알려 줘요
  const over = await cards[i].evaluate(el => {
    const b = el.querySelector('.body'), last = b.lastElementChild;
    return last.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom - 64;
  });
  if (over) console.warn(`⚠️ ${i + 1}번 카드 글이 넘쳐요. 글을 줄여 주세요.`);
  const f = String(i + 1).padStart(2, '0') + '.png';
  await cards[i].screenshot({ path: path.join(out, f) });
  files.push(f);
}
await browser.close();

const caption = `${day.caption}\n\n${(day.tags || []).join(' ')}`;
fs.writeFileSync(path.join(out, 'caption.txt'), caption);

// 휴대폰에서 넘겨 보는 페이지 (카드 이미지 + 인스타 캡션 복사)
const viewer = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>오늘의 카드뉴스</title>
<meta name="claude:search" content="매일 점심에 받아 보는 인스타그램용 카드뉴스 10장입니다. 경제·재테크, 오늘의 뉴스, 하루 지식과 영어, 블로그 글감을 크림색 그림책 스타일 세로 카드로 옆으로 넘겨 보고, 이미지를 길게 눌러 저장하고 캡션을 복사합니다.">
<link href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Noto+Sans+KR:wght@400;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fdf3dc,#17130d);--ink:light-dark(#161411,#f6efe0);--box:light-dark(#fff,#221d15)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 "Noto Sans KR",sans-serif;word-break:keep-all}
header{padding:16px 18px 4px;display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}
h1{font:400 28px/1.1 "Black Han Sans",sans-serif;margin:0}
.deck{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;gap:12px;padding:12px 18px}
.deck::-webkit-scrollbar{display:none}
.deck img{flex:0 0 min(100%,460px);width:min(100%,460px);aspect-ratio:4/5;scroll-snap-align:center;border:3px solid #161411;border-radius:18px;box-shadow:6px 6px 0 #161411;display:block}
.nav{display:flex;justify-content:center;align-items:center;gap:14px;padding:6px}
.nav button,.cap button{min-width:54px;min-height:44px;border-radius:14px;border:2.5px solid var(--ink);background:var(--box);color:var(--ink);font:400 18px "Black Han Sans",sans-serif;cursor:pointer;box-shadow:3px 3px 0 var(--ink)}
.nav button:focus-visible,.cap button:focus-visible{outline:3px solid #3aa0e0;outline-offset:3px}
#count{font:400 18px "Black Han Sans",sans-serif;min-width:64px;text-align:center}
.cap{margin:12px 18px 28px;padding:16px;background:var(--box);border:2.5px solid var(--ink);border-radius:18px;max-width:640px}
.cap pre{white-space:pre-wrap;font:15px/1.6 "Noto Sans KR",sans-serif;margin:10px 0 0}
.cap .top{display:flex;justify-content:space-between;align-items:center;gap:10px}
.cap b{font:400 20px "Black Han Sans",sans-serif}
.tip{font-size:14px;opacity:.75;margin:0 18px}
</style></head><body>
<header><h1>${esc(day.date)} (${esc(day.dow)}) 카드뉴스</h1></header>
<p class="tip">이미지를 길게 눌러 사진에 저장한 뒤 인스타그램에 순서대로 올리세요.</p>
<main class="deck" id="deck">${files.map((f, i) => `<img src="${f}" alt="${i + 1}번째 카드">`).join('')}</main>
<nav class="nav"><button id="prev" aria-label="이전 카드">←</button><span id="count">1 / ${files.length}</span><button id="next" aria-label="다음 카드">→</button></nav>
<section class="cap"><div class="top"><b>인스타 캡션</b><button id="copy">복사</button></div><pre id="caption">${esc(caption)}</pre></section>
<script>
{
  const deck = document.getElementById('deck');
  const imgs = [...deck.querySelectorAll('img')];
  const count = document.getElementById('count');
  let cur = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = i => { cur = Math.max(0, Math.min(imgs.length - 1, i)); imgs[cur].scrollIntoView({behavior: reduce ? 'auto' : 'smooth', inline: 'center', block: 'nearest'}); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.intersectionRatio > .6) { cur = imgs.indexOf(e.target); count.textContent = (cur + 1) + ' / ' + imgs.length; } }), {root: deck, threshold: [.6]});
  imgs.forEach(im => io.observe(im));
  document.getElementById('prev').addEventListener('click', () => go(cur - 1));
  document.getElementById('next').addEventListener('click', () => go(cur + 1));
  document.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
  const btn = document.getElementById('copy');
  btn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(document.getElementById('caption').textContent); btn.textContent = '복사됨'; }
    catch { btn.textContent = '길게 눌러 복사'; }
  });
}
</script></body></html>`;
fs.writeFileSync(path.join(out, 'index.html'), viewer);
console.log(`완료: ${files.length}장 → ${out}`);
