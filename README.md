# Barfood — demo web (no oficial)

Demostración conceptual de una web para **Barfood (alimentación BARF, Pergamino)**.
Es una propuesta: **no es la web oficial, no fue aprobada por Barfood** y los datos comerciales son de muestra.

## Qué incluye
- `index.html`, `styles.css`, `script.js`: sitio estático en HTML, CSS y JS puros (sin frameworks ni librerías).
- `assets/`: logo y fotos de las capturas de Instagram (reemplazables).
- `wrangler.jsonc`: configuración para desplegar con Cloudflare Workers (assets estáticos).
- No usa D1 ni otro servicio: la demo no necesita persistencia.

## Fotos de ejemplo (una foto real por producto)
Cada producto tiene una foto de Unsplash (licencia libre, uso comercial permitido) que coincide con su nombre:
perro adulto, cachorro, gato adulto, gatito, huesos carnosos y vísceras y verduras (carne cruda con verduras).

La web busca cada foto primero en `assets/fotos/` y, si no está, la carga de internet. Para tener todo guardado y funcionando sin internet, corré una vez (Node 18+, con internet):

    node armar-html-completo.mjs

Eso baja las fotos a `assets/fotos/` y arma `barfood-demo-completo.html`, un único archivo con todo adentro para abrir en el celu.
Si una foto no carga, se muestra un mosaico con el nombre del producto. Para usar fotos propias, guardalas en `assets/fotos/` con el mismo nombre (`perro-adulto.jpg`, `cachorro.jpg`, `gato-adulto.jpg`, `gatito.jpg`, `huesos.jpg`, `visceras.jpg`).
Las tipografías (Bricolage Grotesque y Figtree) vienen de Google Fonts y necesitan internet.

## Qué editar
Todo está en `script.js` (arriba del archivo):
- `CONFIG.whatsappNumber`: número de WhatsApp **placeholder**. Reemplazarlo por el real (solo dígitos, con código de país, ej. `549` + área + número).
- `PRODUCTS`: productos de muestra (nombre, descripción, categoría, foto).
- `CALC`: porcentajes y proporciones de la calculadora. Son **valores de ejemplo** copiados de la calculadora actual de Barfood; validarlos con un profesional antes de publicar.

Los colores están en las variables `:root` de `styles.css`.

## Correr en local
Cualquier servidor estático sirve:

    python3 -m http.server 8080

y abrir http://localhost:8080

## Desplegar (GitHub → Cloudflare Workers)
1. Subir el proyecto a un repo de GitHub.
2. En Cloudflare: Workers & Pages → Create → Import a repository → elegir el repo.
3. Comando de build: ninguno. Comando de deploy: `npx wrangler deploy`.
4. Cloudflare publica la carpeta `public/` (definida en `wrangler.jsonc`).

> Si se edita el sitio, copiar `index.html`, `styles.css`, `script.js` y `assets/` a `public/` antes de subir:
>
>     cp index.html styles.css script.js public/ && cp -r assets public/

## Antes de mostrarlo
- La demo lleva `noindex` para que no se indexe como si fuera oficial.
- Reemplazar fotos y textos de muestra, y confirmar con Barfood cualquier dato real (precios, zonas, horarios, teléfono).

## Grabar un video de la demo (opcional)
Con Node 18+, Playwright y ffmpeg instalados: `node grabar-demo-barfood-win.mjs`. Levanta su propio servidor, graba un recorrido vertical 1080x1920 y deja el MP4 en `../barfood-video/`. No toca el sitio ni se publica (Cloudflare solo sirve `public/`).
