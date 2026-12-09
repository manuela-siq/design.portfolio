// Baixa as imagens do site antigo (Adobe Portfolio) e coloca em cada projeto.
// Roda sozinho pelo GitHub (aba Actions → "Importar imagens da Adobe"),
// ou no computador com: node scripts/importar-adobe.mjs
//
// Só preenche o que está vazio: se um projeto já tem imagens, ele é pulado.
// Para importar de novo um projeto, apague a lista "imagens" e a "capa" dele.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CONTENT = path.join(ROOT, 'content');
const IMG_DIR = path.join(ROOT, 'public', 'images');
const SITE_ADOBE = 'https://manusiqueira.myportfolio.com';
const lerJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const salvarJSON = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n');
const NAVEGADOR = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', accept: 'text/html,application/xhtml+xml,image/avif,image/webp,*/*;q=0.8', 'accept-language': 'pt-BR,pt;q=0.9,en;q=0.8' };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function baixarTexto(url) {
  for (let t = 1; t <= 3; t++) {
    try {
      const r = await fetch(url, { headers: NAVEGADOR });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } catch (e) {
      if (t === 3) throw e;
      await espera(1500 * t);
    }
  }
}

async function baixarArquivo(url, destino) {
  for (let t = 1; t <= 3; t++) {
    try {
      const r = await fetch(url, { headers: NAVEGADOR });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
      return true;
    } catch (e) {
      if (t === 3) { console.warn('   ! não consegui baixar', url, e.message); return false; }
      await espera(1500 * t);
    }
  }
}

// ---- leitura das páginas da Adobe ----
const limpar = (u) => u.replace(/&amp;/g, '&').replace(/\\u002F/gi, '/').replace(/\\\//g, '/').replace(/[\\"']+$/, '');

// id da imagem = o código depois da pasta da conta, antes do primeiro "_"
function idDaImagem(url) {
  const arquivo = new URL(url).pathname.split('/').pop();
  return arquivo.split('_')[0].split('.')[0];
}
// tamanho aproximado do arquivo pelo nome (ex.: _rw_1920.jpg → 1920)
function tamanho(url) {
  const nome = new URL(url).pathname.split('/').pop();
  let m = nome.match(/_rw_(\d+)/); if (m) return Number(m[1]);
  m = nome.match(/_rwc_[\dx]*x(\d+)x\d+/); if (m) return Number(m[1]);
  if (/_car_/.test(nome)) return 300; // recorte de capa
  return 500;
}
const ehImagem = (u) => /\.(jpe?g|png|gif|webp)$/i.test(new URL(u).pathname);

function lerPagina(html) {
  const og = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  const corpoIni = html.search(/<body/i);
  const corpo = corpoIni >= 0 ? html.slice(corpoIni) : html;
  const normal = limpar(corpo);
  const achadas = [...normal.matchAll(/https?:\/\/cdn\.myportfolio\.com\/[^"'\s<>)\\]+/g)].map((m) => m[0]);
  const ordem = [];
  const melhor = new Map();
  for (const u of achadas) {
    let url; try { url = new URL(u).href; } catch { continue; }
    if (!ehImagem(url)) continue;
    const id = idDaImagem(url);
    if (!melhor.has(id)) { ordem.push(id); melhor.set(id, url); }
    else if (tamanho(url) > tamanho(melhor.get(id))) melhor.set(id, url);
  }
  return { capa: og ? limpar(og[1]) : '', imagens: ordem.map((id) => ({ id, url: melhor.get(id) })) };
}

const extensao = (url) => (new URL(url).pathname.match(/\.(jpe?g|png|gif|webp)$/i)?.[1] || 'jpg').toLowerCase().replace('jpeg', 'jpg');

// ---- programa ----
const alvos = [];
const dirProj = path.join(CONTENT, 'projetos');
for (const f of fs.readdirSync(dirProj).filter((f) => f.endsWith('.json'))) {
  const arq = path.join(dirProj, f);
  const p = lerJSON(arq);
  if (p.adobeUrl) alvos.push({ tipo: 'projeto', arq, dados: p, slug: f.replace(/\.json$/, '') });
}
const zineArq = path.join(CONTENT, 'zine.json');
const sobreArq = path.join(CONTENT, 'sobre.json');
if (lerJSON(zineArq).adobeUrl) alvos.push({ tipo: 'zine', arq: zineArq, dados: lerJSON(zineArq), slug: 'zine' });
if (lerJSON(sobreArq).adobeUrl) alvos.push({ tipo: 'sobre', arq: sobreArq, dados: lerJSON(sobreArq), slug: 'sobre' });

console.log(`Lendo ${alvos.length} páginas de ${SITE_ADOBE} …`);
for (const a of alvos) {
  try { a.pagina = lerPagina(await baixarTexto(a.dados.adobeUrl)); }
  catch (e) { console.warn(' ! não abriu', a.dados.adobeUrl, e.message); a.pagina = null; }
  await espera(250);
}

// imagens que aparecem em muitas páginas (logo, foto do cabeçalho…) não são do projeto
const lidas = alvos.filter((a) => a.pagina);
const contagem = new Map();
for (const a of lidas) for (const im of new Set(a.pagina.imagens.map((i) => i.id))) contagem.set(im, (contagem.get(im) || 0) + 1);
const comuns = new Set([...contagem].filter(([, n]) => lidas.length >= 4 && n >= Math.max(3, lidas.length * 0.4)).map(([id]) => id));
if (comuns.size) console.log(`Ignorando ${comuns.size} imagem(ns) que aparecem em todas as páginas (cabeçalho/logo).`);

let totalImgs = 0;
for (const a of lidas) {
  const imgs = a.pagina.imagens.filter((i) => !comuns.has(i.id));
  const pasta = a.tipo === 'projeto' ? `projetos/${a.slug}` : a.slug;
  const d = a.dados;
  const rel = (nome) => `/images/${pasta}/${nome}`;

  if (a.tipo === 'projeto') {
    if (d.imagens?.length) { console.log(`- ${a.slug}: já tem imagens, pulei`); continue; }
    console.log(`- ${a.slug}: ${imgs.length} imagens`);
    const lista = [];
    for (const [n, im] of imgs.entries()) {
      const nome = `${String(n + 1).padStart(2, '0')}.${extensao(im.url)}`;
      if (await baixarArquivo(im.url, path.join(IMG_DIR, pasta, nome))) lista.push(rel(nome));
    }
    d.imagens = lista;
    if (!d.capa) {
      if (a.pagina.capa && await baixarArquivo(a.pagina.capa, path.join(IMG_DIR, pasta, `capa.${extensao(a.pagina.capa)}`))) d.capa = rel(`capa.${extensao(a.pagina.capa)}`);
      else if (lista[0]) d.capa = lista[0];
    }
    totalImgs += lista.length;
  } else if (a.tipo === 'zine') {
    if (d.paginas?.length) { console.log('- zine: já tem páginas, pulei'); continue; }
    console.log(`- zine: ${imgs.length} páginas`);
    const lista = [];
    for (const [n, im] of imgs.entries()) {
      const nome = `${String(n + 1).padStart(2, '0')}.${extensao(im.url)}`;
      if (await baixarArquivo(im.url, path.join(IMG_DIR, pasta, nome))) lista.push(rel(nome));
    }
    d.paginas = lista;
    totalImgs += lista.length;
  } else if (a.tipo === 'sobre') {
    if (d.foto) { console.log('- sobre: já tem foto, pulei'); continue; }
    const im = imgs[0]?.url || a.pagina.capa;
    if (im && await baixarArquivo(im, path.join(IMG_DIR, pasta, `foto.${extensao(im)}`))) { d.foto = rel(`foto.${extensao(im)}`); totalImgs++; }
    console.log(`- sobre: ${d.foto ? 'foto importada' : 'nenhuma foto encontrada'}`);
  }
  salvarJSON(a.arq, d);
}
console.log(`\nPronto: ${totalImgs} imagens baixadas para public/images.`);
if (!lidas.length) process.exitCode = 1; // só falha se nenhuma página abriu
