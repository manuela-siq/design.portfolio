// Gera o site em /dist a partir dos arquivos em /content.
// Não precisa instalar nada: só rodar `node build.mjs` (Node 18 ou mais novo).
// Gera duas versões: português (raiz) e inglês (/en).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
// lê um arquivo de conteúdo; se ele não existir ou estiver com erro, avisa e segue com o padrão
const C = (f, padrao = {}) => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8')); }
  catch (e) { console.warn(`! não consegui ler content/${f} (${e.code || e.message}) — usando valores padrão`); return padrao; }
};
const OUT = path.join(ROOT, 'dist');
fs.rmSync(OUT, { recursive: true, force: true });

const site = C('site.json');
const home = C('home.json', { tituloSelecionados: 'trabalhos selecionados' });
const sobre = C('sobre.json', { titulo: 'Sobre mim', texto: '', servicos: [] });
const bespoke = C('bespoke.json', { titulo: 'Bespoke', subtitulo: 'projetos sob medida', itens: [], cor: 'citrico' });
// o zine só aparece no site se existir o arquivo content/zine.json (e ele não estiver marcado como oculto)
const zineAtivo = fs.existsSync(path.join(ROOT, 'content', 'zine.json'));
const zine = zineAtivo ? C('zine.json') : {};
const projetos = fs.readdirSync(path.join(ROOT, 'content/projetos'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ slug: f.replace(/\.json$/, ''), ...C('projetos/' + f) }))
  .filter((p) => p.publicado !== false)
  .map((p) => ({ ...p, slug: p.slug || slugify(p.titulo) }))
  .sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999) || (b.ano ?? 0) - (a.ano ?? 0));

// ordem escolhida no painel (arrastando), em content/ordem.json; quem não estiver na lista vem depois, pelo número "ordem"
const ordemArq = path.join(ROOT, 'content', 'ordem.json');
const ordemPainel = fs.existsSync(ordemArq) ? JSON.parse(fs.readFileSync(ordemArq, 'utf8')) : {};
const slugDe = (ref = '') => String(ref).split('/').pop().replace(/\.json$/, '');
function ordenar(lista, refs) {
  const pos = new Map((refs || []).map((r, i) => [slugDe(r), i]));
  return [...lista].sort((a, b) => (pos.has(a.slug) ? pos.get(a.slug) : 1e6 + (a.ordem ?? 999)) - (pos.has(b.slug) ? pos.get(b.slug) : 1e6 + (b.ordem ?? 999)));
}
const superficie = ordenar(projetos.filter((p) => p.categoria !== 'bespoke'), ordemPainel.trabalhos);
const bespokes = ordenar(projetos.filter((p) => p.categoria === 'bespoke'), ordemPainel.bespoke);
const destaques = [...superficie, ...bespokes].filter((p) => p.destaque);

// ---------- textos fixos da interface ----------
const T = {
  pt: {
    nav: ['Trabalhos', 'Bespoke', 'Zine', 'Sobre', 'Contato'],
    outraLingua: 'EN', outraLinguaNome: 'English version',
    pular: 'Pular para o conteúdo', menu: 'Menu', fechar: 'Fechar',
    titulo: 'Design Portfolio',
    trabalhos: 'Trabalhos', trabalhosSub: 'design de superfície, estampas e produto',
    bespokeSub: 'papelaria sob medida', zineSub: 'projeto autoral',
    todos: 'Todos', filtrar: 'Filtrar por marca',
    cliente: 'marca', ano: 'ano', area: 'área',
    areaSup: 'design de superfície', areaBes: 'projetos sob medida',
    proximo: 'próximo projeto', voltar: 'voltar',
    conversar: 'vamos conversar', imagem: 'imagem',
    oQueFaco: 'o que eu faço',
    contato: 'Contato', contatoSub: 'Conte um pouco sobre o seu projeto. Entrarei em contato em breve.',
    nome: 'Nome', email: 'E-mail', mensagem: 'Mensagem', enviar: 'Enviar',
    ant: 'Anterior', prox: 'Próxima', pagAnt: 'Página anterior', pagProx: 'Próxima página',
    zineDica: 'Arraste para o lado, use as setas ou clique nas bordas.',
  },
  en: {
    nav: ['Work', 'Bespoke', 'Zine', 'About', 'Contact'],
    outraLingua: 'PT', outraLinguaNome: 'Versão em português',
    pular: 'Skip to content', menu: 'Menu', fechar: 'Close',
    titulo: 'Design Portfolio',
    trabalhos: 'Work', trabalhosSub: 'surface, print and product design',
    bespokeSub: 'bespoke stationery', zineSub: 'personal project',
    todos: 'All', filtrar: 'Filter by brand',
    cliente: 'brand', ano: 'year', area: 'field',
    areaSup: 'surface design', areaBes: 'made-to-order projects',
    proximo: 'next project', voltar: 'back',
    conversar: "let's talk", imagem: 'image',
    oQueFaco: 'what I do',
    contato: 'Contact', contatoSub: "Tell me a little about your project. I'll be in touch soon.",
    nome: 'Name', email: 'E-mail', mensagem: 'Message', enviar: 'Send',
    ant: 'Previous', prox: 'Next', pagAnt: 'Previous page', pagProx: 'Next page',
    zineDica: 'Drag sideways, use the arrows or click the edges.',
  },
};

// ---------- utilidades ----------
function slugify(s = '') {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paras = (t = '') => String(t).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const cor = (nome) => site.cores.find((c) => c.nome === nome) || site.cores[0];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
// regra: a cor de um projeto nunca pode sumir no fundo da página onde aparece
function corVisivel(nome, fundoPagina) {
  const c = cor(nome), f = cor(fundoPagina);
  if (dist(c.fundo, f.fundo) > 70) return c;
  return lum(f.fundo) > 0.45 ? cor('marinho') : cor('parede');
}
const cliente = (p) => (p.cliente && !['Casamento', 'Projeto pessoal', 'Esboços'].includes(p.cliente) ? p.cliente : '');
const corVars = (nome) => { const c = cor(nome); return `--bg:${c.fundo};--ink:${c.texto}`; };
// campo traduzido: usa "xIngles" na versão em inglês, e o português se estiver vazio
const L = (obj, campo, lang) => (lang === 'en' && obj[campo + 'Ingles']?.length ? obj[campo + 'Ingles'] : obj[campo]);
// caminhos relativos, para funcionar em qualquer hospedagem (e abrindo o arquivo direto no computador)
const asset = (src, raiz) => !src ? '' : /^(https?:)?\/\//.test(src) ? src : raiz + src.replace(/^\/+/, '');
const titulo = (p) => (p.cliente && !['Casamento', 'Projeto pessoal', 'Esboços'].includes(p.cliente) && !p.titulo.includes(p.cliente) ? `${p.cliente} — ${p.titulo}` : p.titulo);

function card(p, pre, raiz, fundoPagina) {
  const c = corVisivel(p.cor, fundoPagina);
  return `<a class="card${p.capa ? '' : ' sem-capa'}" href="${pre}projetos/${p.slug}.html" data-cliente="${esc(p.cliente || '')}">
    <span class="capa" style="--vbg:${c.fundo};--vink:${c.texto}">${p.capa ? `<img src="${esc(asset(p.capa, raiz))}" alt="" loading="lazy" decoding="async">` : `<span class="ph-t">${esc(p.titulo)}</span>`}
      <span class="veu"><span class="card-t">${esc(p.titulo)}</span>${cliente(p) ? `<span class="card-c">${esc(cliente(p))}</span>` : ''}<span class="card-a">${esc(p.ano ?? '')}</span></span>
    </span>
    <span class="legenda">${esc(p.titulo)}${cliente(p) ? ` <small>${esc(cliente(p))}</small>` : ''}</span>
  </a>`;
}

// ---------- molde de página ----------
const MENU = [['trabalhos.html', 'trabalhos', 0], ['bespoke.html', 'bespoke', 1], ['zine.html', 'zine', 2], ['sobre.html', 'sobre', 3], ['contato.html', 'contato', 4]]
  .filter(([, k]) => k !== 'zine' || (zineAtivo && zine.publicado !== false));
const PAGINAS = MENU.map((m) => m[0]);

function page(lang, { file, title, desc, body, ativo = '', tema = 'creme', classe = '', og = '' }) {
  const t = T[lang];
  const caminho = lang === 'en' ? 'en/' + file : file;           // onde o arquivo fica
  const raiz = '../'.repeat(caminho.split('/').length - 1);       // volta até a raiz do site
  const pre = raiz + (lang === 'en' ? 'en/' : '');                // início das páginas deste idioma
  const outro = raiz + (lang === 'en' ? '' : 'en/') + file;       // mesma página no outro idioma
  const nomeSite = `${site.nome} — ${t.titulo}`;
  const full = title ? `${title} — ${site.nome}` : nomeSite;
  const descricao = desc || L(site, 'descricao', lang);
  const base = site.url ? site.url.replace(/\/$/, '') + '/' : '';
  const ogImg = og ? (/^https?:/.test(og) ? og : base ? base + og.replace(/^\/+/, '') : '') : '';
  const html = `<!DOCTYPE html>
<html lang="${lang === 'en' ? 'en' : 'pt-BR'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(descricao)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:type" content="website">
${ogImg ? `<meta property="og:image" content="${esc(ogImg)}">` : ''}
${base ? `<link rel="canonical" href="${esc(base + caminho.replace(/index\.html$/, ''))}">
<link rel="alternate" hreflang="pt-BR" href="${esc(base + file.replace(/index\.html$/, ''))}">
<link rel="alternate" hreflang="en" href="${esc(base + 'en/' + file.replace(/index\.html$/, ''))}">` : ''}
<link rel="icon" href="${raiz}assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${raiz}assets/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${raiz}assets/apple-touch-icon.png">
<link rel="manifest" href="${raiz}assets/site.webmanifest">
<meta name="theme-color" content="#7083C0">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,200..700&family=Instrument+Serif:ital@0;1&family=Jost:wght@300;400;500&display=swap">
<link rel="stylesheet" href="${raiz}assets/style.css">
</head>
<body class="${classe}" style="${corVars(tema)}">
<a class="pular" href="#conteudo">${t.pular}</a>
<header class="topo">
  <button class="menu-btn" aria-expanded="false" aria-controls="nav" data-abrir="${t.menu}" data-fechar="${t.fechar}">${t.menu}</button>
  <nav id="nav" class="nav">
    <a class="inicio" href="${pre}index.html"${classe.includes('pg-home') ? ' aria-current="page"' : ''}>${t.titulo}</a>
    ${MENU.map(([h, k, i]) => `<a href="${pre}${h}"${k === ativo ? ' aria-current="page"' : ''}>${t.nav[i]}</a>`).join('')}
  </nav>
  <a class="lingua" href="${outro}" hreflang="${lang === 'en' ? 'pt-BR' : 'en'}" title="${t.outraLinguaNome}" aria-label="${t.outraLinguaNome}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/></svg>${t.outraLingua}</a>
</header>
<main id="conteudo">
${body({ pre, raiz, t })}
</main>
<footer class="rodape">
  ${site.instagram ? `<a class="assinatura" href="https://instagram.com/${esc(site.instagram.replace(/^@/, ''))}" rel="me" target="_blank">${esc(L(site, 'assinatura', lang) || '@' + site.instagram.replace(/^@/, ''))} <span aria-hidden="true">↗</span></a>` : ''}
  <div class="rodape-linha">
    <span>${esc(L(site, 'tagline', lang) || '')}</span>
    <span>© ${new Date().getFullYear()} ${esc(site.nome)}</span>
  </div>
</footer>
<script src="${raiz}assets/site.js" defer></script>
${classe.includes('pg-zine') ? `<script src="${raiz}assets/zine.js" defer></script>` : ''}
</body>
</html>
`;
  const dest = path.join(OUT, caminho);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
}

const cabeca = (titulo, sub, extra = '') => `<section class="cabeca">
  <h1 class="titulo-pagina">${esc(titulo)}</h1>
  ${sub ? `<p class="fino">${esc(sub)}</p>` : ''}
  ${extra}
</section>`;

const convite = (href, titulo, sub) => `<a class="convite" href="${href}"><span class="convite-t">${esc(titulo)}<small class="fino">${esc(sub)}</small></span><span class="convite-seta" aria-hidden="true">→</span></a>`;

// ---------- páginas ----------
for (const lang of ['pt', 'en']) {
  const pg = (o) => page(lang, o);

  // abertura
  pg({
    file: 'index.html', classe: 'pg-home', tema: 'envelope', og: destaques[0]?.capa,
    body: ({ pre, raiz, t }) => `
<section class="hero">
  <p class="fino">${esc(site.nome)}</p>
  <h1 class="titulo-home">${t.titulo}</h1>
  <p class="chamada">${esc(L(site, 'chamada', lang))}</p>
</section>
<section class="convites">
  ${convite(pre + 'trabalhos.html', t.trabalhos, t.trabalhosSub)}
  ${convite(pre + 'bespoke.html', 'Bespoke', t.areaBes)}
  ${PAGINAS.includes('zine.html') ? convite(pre + 'zine.html', zine.titulo || 'Zine', t.zineSub) : ''}
</section>`,
  });

  // lista de trabalhos
  pg({
    file: 'trabalhos.html', title: T[lang].trabalhos, ativo: 'trabalhos', classe: 'pg-trabalhos', tema: 'nevoa',
    body: ({ pre, raiz, t }) => `
${cabeca(t.trabalhos, t.trabalhosSub, `<div class="filtros" role="group" aria-label="${t.filtrar}">
    <button class="filtro" aria-pressed="true" data-f="">${t.todos}</button>
    ${[...new Set(superficie.map((p) => p.cliente).filter(Boolean))].map((c) => `<button class="filtro" aria-pressed="false" data-f="${esc(c)}">${esc(c)}</button>`).join('')}
  </div>`)}
<section class="grade-cards">${superficie.map((p) => card(p, pre, raiz, 'nevoa')).join('')}</section>`,
  });

  // bespoke
  pg({
    file: 'bespoke.html', title: 'Bespoke', ativo: 'bespoke', classe: 'pg-bespoke', tema: bespoke.cor || 'citrico',
    desc: L(bespoke, 'subtitulo', lang),
    body: ({ pre, raiz }) => `
${cabeca(bespoke.titulo || 'Bespoke', L(bespoke, 'subtitulo', lang), `<hr class="divisor"><ul class="itens">${(L(bespoke, 'itens', lang) || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`)}
${bespoke.imagem ? `<section class="banner-img"><img src="${esc(asset(bespoke.imagem, raiz))}" alt="" loading="lazy"></section>` : ''}
<section class="grade-cards">${bespokes.map((p) => card(p, pre, raiz, bespoke.cor || 'citrico')).join('')}</section>`,
  });

  // zine
  if (PAGINAS.includes('zine.html')) {
  const zinePaginas = zine.paginas?.length ? zine.paginas : Array.from({ length: 10 }, () => '');
  pg({
    file: 'zine.html', title: zine.titulo, ativo: 'zine', classe: 'pg-zine', tema: zine.cor, desc: L(zine, 'texto', lang),
    body: ({ raiz, t }) => `
${cabeca(zine.titulo, L(zine, 'texto', lang))}
<section class="livro-area" style="--prop:${Number(zine.proporcao) || 1.3}">
  <div class="livro" data-livro aria-roledescription="livro" aria-label="${esc(zine.titulo)}" tabindex="0">
    ${zinePaginas.map((src, i) => `<div class="pagina">${src ? `<img src="${esc(asset(src, raiz))}" alt="${i + 1}" draggable="false"${i > 3 ? ' loading="lazy"' : ''}>` : `<span class="pagina-vazia">${i === 0 ? esc(zine.titulo) : i + 1}</span>`}</div>`).join('')}
  </div>
  <button class="seta seta-esq" data-virar="-1" aria-label="${t.pagAnt}">←</button>
  <button class="seta seta-dir" data-virar="1" aria-label="${t.pagProx}">→</button>
  <p class="livro-pos" hidden data-capa="" data-contra="" data-pags="" data-pag=""></p>
</section>`,
  });

  }

  // sobre
  pg({
    file: 'sobre.html', title: L(sobre, 'titulo', lang), ativo: 'sobre', classe: 'pg-sobre', tema: 'papel-rosa',
    desc: L(sobre, 'texto', lang).split('\n')[0], og: sobre.foto,
    body: ({ pre, raiz, t }) => `
<section class="cabeca sobre-topo">
  <h1 class="titulo-pagina">${esc(L(sobre, 'titulo', lang))}</h1>
  <p class="fino sobre-linha">${(L(sobre, 'subtitulo', lang) || '').split(/\s+e\s+|\s+and\s+/).map((x) => `<span>${esc(x)}</span>`).join('<span class="ponto">·</span>')}</p>
</section>
<section class="sobre">
  <figure class="retrato">
    <span class="moldura">${sobre.foto ? `<img src="${esc(asset(sobre.foto, raiz))}" alt="${esc(site.nome)}">` : `<span class="foto-vazia" aria-hidden="true"></span>`}</span>
  </figure>
  <div class="sobre-texto">${paras(L(sobre, 'texto', lang))}</div>
  <div class="sobre-texto sobre-extra">
    <h2 class="sobre-sub">${t.oQueFaco}</h2>
    <ul class="lista">${(L(sobre, 'servicos', lang) || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
  </div>
</section>`,
  });

  // contato
  pg({
    file: 'contato.html', title: T[lang].contato, ativo: 'contato', classe: 'pg-contato', tema: 'manteiga',
    body: ({ t }) => `
<section class="envelope">
  <form class="carta" data-chaves="${esc((site.formularioChaves || []).join(','))}" data-assunto="${esc(site.assuntoEmail || '')}" data-lang="${lang}" novalidate>
    <h1 class="titulo-pagina">${t.contato}</h1>
    <p class="carta-sub">${t.contatoSub}</p>
    <label>${t.nome}<input name="name" autocomplete="name" required></label>
    <label>${t.email}<input name="email" type="email" autocomplete="email" required></label>
    <label>${t.mensagem}<textarea name="message" rows="6" required></textarea></label>
    <input type="checkbox" name="botcheck" class="isca" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button class="enviar" type="submit">${t.enviar}</button>
    <p class="status" role="status" aria-live="polite"></p>
  </form>
</section>`,
  });

  // páginas de projeto
  for (const p of projetos) {
    const lista = p.categoria === 'bespoke' ? bespokes : superficie;
    const prox = lista[(lista.indexOf(p) + 1) % lista.length];
    const imgs = p.imagens?.length ? p.imagens : Array.from({ length: p.layout === 'coluna' ? 3 : 6 }, () => '');
    const bes = p.categoria === 'bespoke';
    const texto = L(p, 'texto', lang), resumo = L(p, 'resumo', lang);
    pg({
      file: `projetos/${p.slug}.html`, title: titulo(p), ativo: bes ? 'bespoke' : 'trabalhos',
      classe: 'pg-projeto', tema: p.cor, desc: resumo || texto?.split('\n')[0] || `${titulo(p)} (${p.ano})`, og: p.capa,
      body: ({ pre, raiz, t }) => `
<article>
  <header class="proj-cabeca">
    <a class="voltar fino" href="${pre}${bes ? 'bespoke' : 'trabalhos'}.html">← ${bes ? 'bespoke' : t.trabalhos}</a>
    <h1 class="proj-titulo">${esc(p.titulo)}</h1>
    <dl class="proj-meta">
      ${p.cliente ? `<div><dt>${t.cliente}</dt><dd>${esc(p.cliente)}</dd></div>` : ''}
      ${p.ano ? `<div><dt>${t.ano}</dt><dd>${esc(p.ano)}</dd></div>` : ''}
      <div><dt>${t.area}</dt><dd>${bes ? t.areaBes : t.areaSup}</dd></div>
    </dl>
    ${resumo ? `<p class="proj-resumo">${esc(resumo)}</p>` : ''}
    ${texto ? `<div class="proj-texto">${paras(texto)}</div>` : ''}
  </header>
  <div class="galeria lay-${esc(p.layout || 'grade')}">
    ${imgs.map((src, n) => src
      ? `<figure><img src="${esc(asset(src, raiz))}" alt="${esc(titulo(p))} — ${n + 1}" loading="${n < 2 ? 'eager' : 'lazy'}" decoding="async"></figure>`
      : `<figure class="ph" aria-hidden="true"><span>${t.imagem} ${n + 1}</span></figure>`).join('')}
  </div>
</article>
${prox && prox !== p ? `<a class="proximo" href="${pre}projetos/${prox.slug}.html" style="${(() => { const c = corVisivel(prox.cor, p.cor); return `--bg:${c.fundo};--ink:${c.texto}`; })()}">
  <span class="fino">${t.proximo}</span>
  <span class="proximo-t">${esc(prox.titulo)} <span aria-hidden="true">→</span></span>
  ${cliente(prox) ? `<span class="fino">${esc(cliente(prox))}</span>` : ''}
</a>` : ''}`,
    });
  }
}

// ---------- arquivos de apoio ----------
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src, { withFileTypes: true })) {
    const a = path.join(src, f.name), b = path.join(dst, f.name);
    f.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}
copyDir(path.join(ROOT, 'assets'), path.join(OUT, 'assets'));
copyDir(path.join(ROOT, 'public'), OUT);

if (site.url) {
  const base = site.url.replace(/\/$/, '');
  const urls = ['', ...PAGINAS, ...projetos.map((p) => `projetos/${p.slug}.html`)];
  const todas = [...urls, ...urls.map((u) => 'en/' + u)];
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${todas.map((u) => `  <url><loc>${base}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`Pronto: ${projetos.length} projetos (${destaques.length} em destaque), em português e inglês → dist/`);
