// Trava contra apagar posts: antes de publicar, confere se todo post que está no ar
// (sitemap do blog) existe na fonte (src/posts.generated.js). Se faltar algum,
// a publicação para, para ninguém apagar post publicado por outra via.
// Rodado pelo workflow depois do build. Para publicar mesmo assim: rodar o
// workflow à mão com "forcar" = sim.
import { POSTS } from '../src/posts.generated.js';

const URL_SITEMAP = 'https://vladimirhersen.com.br/blog/sitemap.xml';
const fonte = new Set(POSTS.map(p => p.slug));

let xml;
try {
  const r = await fetch(`${URL_SITEMAP}?t=${Date.now()}`, { headers: { 'cache-control': 'no-cache' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  xml = await r.text();
} catch (e) {
  console.error(`Trava: não consegui ler o blog no ar (${e.message}). Publicação parada por segurança.`);
  process.exit(1);
}

const noAr = [...xml.matchAll(/<loc>https:\/\/vladimirhersen\.com\.br\/blog\/([a-z0-9-]+)\/<\/loc>/g)]
  .map(m => m[1]).filter(s => s !== 'tema');
const faltando = noAr.filter(s => !fonte.has(s));

if (faltando.length) {
  console.error('Trava: estes posts estão no ar mas não estão em blog/posts/ da main.');
  console.error('Publicar agora apagaria todos eles. Acrescente-os à fonte antes:');
  for (const s of faltando) console.error(`  - https://vladimirhersen.com.br/blog/${s}/`);
  process.exit(1);
}
console.log(`Trava ok: os ${noAr.length} posts no ar estão na fonte (${fonte.size} na fonte).`);
