# Portfolio — Manuela Siqueira

O site é gerado a partir dos arquivos da pasta `content/`. Você não precisa mexer em código: as edições são feitas por um painel visual, e o site se atualiza sozinho a cada mudança.

## Como colocar no ar (uma vez só, uns 15 minutos)

1. **Crie uma conta no GitHub** (github.com), se ainda não tiver.
2. **Crie um repositório novo**: botão **New**, nome `portfolio`, visibilidade **Public**, depois **Create repository**.
3. **Suba os arquivos**: na página do repositório, clique em **uploading an existing file** e arraste **todo o conteúdo** desta pasta.
   - No Mac, aperte `Cmd + Shift + .` no Finder antes de arrastar, para aparecerem os arquivos ocultos `.github` e `.pages.yml`. Eles são essenciais.
   - Clique em **Commit changes**.
4. **Ligue o GitHub Pages**: no repositório, abra **Settings → Pages** e, em **Source**, escolha **GitHub Actions**.
5. **Importe as imagens da Adobe**: abra **Actions → Importar imagens da Adobe → Run workflow**. Em poucos minutos todas as imagens do site antigo são baixadas e encaixadas em cada projeto. Depois disso, o site é publicado sozinho.
6. Seu site fica em `https://SEU-USUARIO.github.io/portfolio/`. O endereço também aparece em **Settings → Pages**.

> Importante: faça o passo 5 **antes** de cancelar o Adobe Portfolio, porque as imagens são copiadas de lá.

## Formulário de contato (sem mostrar seus e-mails)

O formulário envia as mensagens pelo **Web3Forms** (gratuito, 250 mensagens por mês). Seus e-mails nunca aparecem no site.

1. Entre em **web3forms.com**, digite `siq.manu@gmail.com` e clique em **Create Access Key**. A chave chega no seu e-mail.
2. Repita com `contato@estudiogialla.com`. Cada chave manda para um endereço, e o site envia para os dois.
3. No painel (*Configurações gerais → Chaves do formulário*), cole as duas chaves, uma em cada linha, e salve.

Para receber em um endereço só, use uma chave só.

## Versão em inglês

O site tem uma versão em inglês completa (botão **EN** no menu). Os campos com "(inglês)" no painel são as traduções. Se um campo em inglês ficar vazio, aparece o texto em português.

## Como editar (adicionar projetos, trocar cor, layout, textos)

1. Entre em **app.pagescms.org** com a sua conta do GitHub e escolha o repositório `portfolio`.
2. No menu da esquerda aparecem **Projetos, Configurações gerais, Abertura, Sobre mim, Página Bespoke e Zine**.
3. Para um **projeto novo**, use **Projetos → Add an entry**. Preencha título, cliente, ano, onde ele aparece (Trabalhos ou Bespoke), a cor, o layout, a capa e as imagens. Clique em **Save**.
4. Em 1 ou 2 minutos o site está atualizado.

O que dá para controlar por projeto:
- **Cor da página**: uma das cores da paleta. Se a cor ficar parecida demais com o fundo da página onde o projeto aparece, o site troca sozinho por uma que dê contraste. Os tons podem ser ajustados em *Configurações gerais → Paleta*.
- **Layout**: grade (2 colunas), mosaico (uma grande, duas menores) ou coluna (uma por vez).
- **Aparece na abertura?**: coloca o projeto na faixa de destaques da página inicial.
- **Ordem**: número menor aparece primeiro.
- **Publicado**: desmarque para esconder o projeto sem apagá-lo.

Para várias imagens de uma vez, arraste todas juntas na janela de upload do painel. Outra opção é usar o próprio GitHub (*Add file → Upload files*) na pasta `public/images`.

## Domínio próprio (opcional)

Se quiser `manusiqueira.com` em vez do endereço do GitHub: compre o domínio (Registro.br para `.com.br`, ou Cloudflare/Namecheap para `.com`), vá em **Settings → Pages → Custom domain** e siga as instruções. Depois preencha o **Endereço do site** em *Configurações gerais*. Isso ativa o mapa do site para o Google.

## Alternativas de hospedagem

O mesmo repositório também funciona no **Netlify** e no **Cloudflare Pages**, ambos gratuitos. Basta conectar o repositório e usar o comando de build `node build.mjs`, com a pasta de saída `dist`.

## Estrutura (para quem for mexer no código)

```
content/            textos e listas (editados pelo painel)
  projetos/*.json   um arquivo por projeto
public/images/      imagens
assets/             estilo (style.css), menu (site.js) e livro do zine (zine.js)
build.mjs           gera o site em dist/  →  node build.mjs
scripts/importar-adobe.mjs   importador das imagens do Adobe Portfolio
```

Para ver no computador: rode `node build.mjs` e abra `dist/index.html` no navegador.
