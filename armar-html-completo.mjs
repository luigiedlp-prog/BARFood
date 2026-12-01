// Baja las fotos de ejemplo (Unsplash, licencia libre) a assets/fotos/ y arma
// barfood-demo-completo.html: UN solo archivo con todo adentro (fotos, CSS y JS),
// que se ve bien aunque abras el archivo desde el celu sin internet.
//
// Uso (Node 18 o superior, con internet):   node armar-html-completo.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname } from 'node:path';

// nombre de archivo -> [id de la foto en Unsplash, ancho]
const FOTOS = {
  'perro-adulto': ['photo-1632236568054-12f36ecee2f6', 1000],
  'cachorro':     ['photo-1647350299221-531e12924a0d', 1000],
  'gato-adulto':  ['photo-1520811607976-6d7812b0ecac', 1000],
  'gatito':       ['photo-1729500253793-d006ba03fdcf', 1000],
  'huesos':       ['photo-1690983329845-638ec321647d', 1000],
  'visceras':     ['photo-1666013942642-b7b54ecafd7d', 1000],
  'golden':       ['photo-1422565096762-bdb997a56a84', 800],
  'gato-azul':    ['photo-1478098711619-5ab0b478d6e6', 800],
  'gato-gris':    ['photo-1516125073169-9e3ecdee83e7', 800],
  'golden-hora':  ['photo-1658633261498-6c3483c101cf', 1400],
};

await mkdir('assets/fotos', { recursive: true });
let ok = 0;
for (const [nombre, [id, w]] of Object.entries(FOTOS)) {
  const destino = `assets/fotos/${nombre}.jpg`;
  try {
    const res = await fetch(`https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const tipo = res.headers.get('content-type') || '';
    if (!res.ok || !tipo.startsWith('image/')) throw new Error(`HTTP ${res.status}`);
    await writeFile(destino, Buffer.from(await res.arrayBuffer()));
    console.log('OK     ', destino);
    ok += 1;
  } catch (err) {
    console.log(existsSync(destino) ? 'YA ESTABA' : 'FALLÓ  ', destino, '-', err.message);
  }
}

// ---- Armado del HTML único ----
const mime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };
const aDataUri = async (ruta) => `data:${mime[extname(ruta)]};base64,${(await readFile(ruta)).toString('base64')}`;

let html = await readFile('index.html', 'utf8');
let css = await readFile('styles.css', 'utf8');
let js = await readFile('script.js', 'utf8');

const archivos = ['assets/mascota.png', 'assets/hero-perro.jpg', 'assets/barf-perro.jpg', ...Object.keys(FOTOS).map((n) => `assets/fotos/${n}.jpg`)];
for (const ruta of archivos) {
  if (!existsSync(ruta)) continue;
  const uri = await aDataUri(ruta);
  html = html.split(ruta).join(uri);
  css = css.split(ruta).join(uri);
  js = js.split(ruta).join(uri);
}

html = html.replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}\n</style>`);
html = html.replace('<script src="script.js"></script>', () => `<script>\n${js}\n</script>`);
await writeFile('barfood-demo-completo.html', html);

console.log(`\n${ok} de ${Object.keys(FOTOS).length} fotos descargadas.`);
console.log(`Listo: barfood-demo-completo.html (${Math.round(html.length / 1024)} KB). Pasalo al celu y abrilo con Chrome.`);
if (ok < Object.keys(FOTOS).length) console.log('Si alguna foto falló, revisá tu conexión y volvé a correr el comando.');
