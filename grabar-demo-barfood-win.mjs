// Graba un recorrido vertical 9:16 (1080x1920) de la demo de Barfood. No modifica el proyecto.
// Uso: node grabar-demo-barfood.mjs [URL]   (default http://127.0.0.1:8080/index.html)
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('./', import.meta.url)).replace(/\\/g, '/');
// Servidor estático propio (no hace falta Python): sirve la carpeta donde está este script
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.ico': 'image/x-icon' };
let server = null;
let URL_DEMO = process.argv[2];
if (!URL_DEMO) {
  server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const file = path.join(OUT, p);
    if (!file.startsWith(path.normalize(OUT))) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('no encontrado'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); res.end(data);
    });
  });
  await new Promise((r) => server.listen(8080, '127.0.0.1', r));
  URL_DEMO = 'http://127.0.0.1:8080/index.html';
}
const tmp = OUT + 'tmp-frames/';
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });

console.log('1/4 Abriendo navegador...');
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 540, height: 960 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  locale: 'es-AR', colorScheme: 'dark',
});
// Seguridad: jamás abrir WhatsApp real
await ctx.route(/wa\.me|whatsapp\.com/, (r) => r.abort());
const page = await ctx.newPage();
ctx.on('page', (p) => { if (p !== page) p.close().catch(() => {}); });
const frames = [];
const cdp = await ctx.newCDPSession(page);
cdp.on('Page.screencastFrame', async (ev) => {
  const file = tmp + String(frames.length).padStart(5, '0') + '.jpg';
  fs.writeFileSync(file, Buffer.from(ev.data, 'base64'));
  frames.push({ t: ev.metadata.timestamp, file });
  await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });
const t0 = Date.now();
const wait = (ms) => page.waitForTimeout(ms);

// Scroll suave con easing (frame a frame), sin tocar el sitio
async function scrollTo(y, ms = 2600) {
  await page.evaluate(([y, ms]) => new Promise((res) => {
    const start = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    const to = Math.max(0, Math.min(y, max)), t0 = performance.now();
    const ease = (t) => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
    (function step(now) {
      const t = Math.min(1, (now - t0) / ms);
      scrollTo({ top: start + (to - start) * ease(t), behavior: 'instant' });
      t < 1 ? requestAnimationFrame(step) : res();
    })(t0);
  }), [y, ms]);
}
const topOf = (sel, off = 90) => page.evaluate(([s, o]) => document.querySelector(s).getBoundingClientRect().top + scrollY - o, [sel, off]);
const goTo = async (sel, ms, off) => scrollTo(await topOf(sel, off), ms);
const center = async (sel, ms = 1400, frac = 0.42) => scrollTo(await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); return scrollY + r.top + r.height / 2 - innerHeight * f; }, [sel, frac]), ms);
const by = async (dy, ms) => scrollTo(await page.evaluate(() => scrollY) + dy, ms);

console.log('2/4 Cargando la pagina y grabando (unos 45 s, no toques nada)...');
await page.goto(URL_DEMO, { waitUntil: 'load', timeout: 60000 });
await page.evaluate(() => document.fonts && document.fonts.ready);
await wait(800);
const tStart = Date.now() / 1000;      // desde acá empieza el contenido útil

// 1. Portada
await wait(2900);
// 2. Exploración suave
await by(500, 2200); await wait(300);
// 3. Productos
await goTo('#productos', 2200); await wait(500);
await by(620, 2100); await wait(450);
await page.click('[data-filter="perro"]'); await wait(900);
await goTo('#que-es-barf', 2300); await wait(700);
// 4. Calculadora
await center('#weight', 2600, 0.45); await wait(300);
await page.click('#weight'); await page.type('#weight', '18', { delay: 140 }); await wait(300);
await center('label:has(input[name="activity"][value="high"])', 800);
await page.click('label:has(input[name="activity"][value="high"])', { force: true }); await wait(500);
await center('#calc-form button[type="submit"]', 800, 0.5); await wait(300);
await page.click('#calc-form button[type="submit"]'); await wait(1200);
await center('#result', 1800, 0.30); await wait(1900);
// 5. Experiencia de pedido (se completa el formulario, NO se envía)
await center('#c-name', 2700, 0.35); await wait(300);
await page.click('#c-name'); await page.type('#c-name', 'Lucía', { delay: 110 });
await page.selectOption('#c-pet', { index: 0 }).catch(() => {}); await wait(200);
await page.click('#c-msg'); await page.type('#c-msg', 'Hola, quiero consultar por el menú.', { delay: 32 });
await wait(900);
await page.evaluate(() => document.activeElement && document.activeElement.blur());
// 6. Cierre
await by(900, 2300);
await wait(3000);

console.log('3/4 Grabacion lista. Armando el video con ffmpeg...');
const tEnd = Date.now() / 1000;
await cdp.send('Page.stopScreencast');
await ctx.close(); await browser.close(); if (server) server.close();

// Armado del video: cuadros 1080x1920 con sus tiempos reales -> 30 fps constantes
let first = frames.findIndex((f) => f.t >= tStart); if (first > 0) first -= 1;
const use = frames.slice(Math.max(first, 0));
let list = '';
use.forEach((f, i) => {
  const next = i + 1 < use.length ? use[i + 1].t : tEnd;
  const start = Math.max(f.t, tStart);
  list += `file '${f.file.replace(/\\/g, '/')}'\nduration ${Math.max(0.001, next - start).toFixed(4)}\n`;
});
list += `file '${use[use.length - 1].file.replace(/\\/g, '/')}'\n`;
fs.writeFileSync(OUT + 'frames.txt', list);
const outDir = OUT + '../barfood-video/'; fs.mkdirSync(outDir, { recursive: true });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', OUT + 'frames.txt',
  '-vf', 'fps=30,scale=1080:1920:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16',
  '-profile:v', 'high', '-level', '4.2', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an',
  outDir + 'barfood-demo-presentacion.mp4']);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('4/4 Listo. Video en la carpeta barfood-video.');
console.log('OK', { frames: frames.length, duracion: +(tEnd - tStart).toFixed(1) });
