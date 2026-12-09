{
  // menu no celular
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', () => {
      const aberto = nav.classList.toggle('aberto');
      btn.setAttribute('aria-expanded', String(aberto));
      btn.textContent = aberto ? btn.dataset.fechar : btn.dataset.abrir;
    });
  }

  // filtros por cliente
  const filtros = document.querySelectorAll('.filtro');
  filtros.forEach((f) => f.addEventListener('click', () => {
    filtros.forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
    const v = f.dataset.f;
    document.querySelectorAll('.grade-cards .card').forEach((c) => { c.hidden = !!v && c.dataset.cliente !== v; });
  }));

  // formulário de contato: envia pelo Web3Forms, sem mostrar os e-mails de destino
  const form = document.querySelector('form.carta');
  if (form) {
    const en = form.dataset.lang === 'en';
    const msg = {
      faltando: en ? 'Please fill in all fields.' : 'Preencha todos os campos, por favor.',
      emailRuim: en ? 'Please check your e-mail address.' : 'Confira o seu e-mail, por favor.',
      enviando: en ? 'Sending…' : 'Enviando…',
      ok: en ? 'Thank you! Your message was sent.' : 'Obrigada! Sua mensagem foi enviada.',
      erro: en ? 'Something went wrong. Please try again in a moment.' : 'Algo deu errado. Tente de novo em instantes.',
      semChave: en ? 'The form is not set up yet.' : 'O formulário ainda não foi configurado.',
    };
    const status = form.querySelector('.status');
    const botao = form.querySelector('.enviar');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const dados = Object.fromEntries(new FormData(form));
      if (dados.botcheck) return; // robô
      if (!dados.name?.trim() || !dados.email?.trim() || !dados.message?.trim()) { status.textContent = msg.faltando; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) { status.textContent = msg.emailRuim; return; }
      const chaves = (form.dataset.chaves || '').split(',').map((s) => s.trim()).filter(Boolean);
      if (!chaves.length) { status.textContent = msg.semChave; return; }
      botao.disabled = true; status.textContent = msg.enviando;
      try {
        const envios = await Promise.all(chaves.map((access_key) => fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key,
            subject: `${form.dataset.assunto || 'Nova mensagem pelo site'} — ${dados.name.trim()}`,
            from_name: 'Portfolio',
            name: dados.name.trim(), email: dados.email.trim(), message: dados.message.trim(),
          }),
        }).then((r) => r.json()).catch(() => ({ success: false }))));
        if (envios.some((r) => r.success)) { form.reset(); status.textContent = msg.ok; }
        else status.textContent = msg.erro;
      } catch { status.textContent = msg.erro; }
      botao.disabled = false;
    });
  }

  // palavra cursiva do fundo (zine, bespoke): a primeira letra fica onde está,
  // e as letras se aproximam até a última aparecer pela metade na borda direita
  const fundos = document.querySelectorAll('.fundo-script');
  function ajustarFundo(el) {
    const txt = el.firstChild;
    if (!txt || txt.nodeType !== 3 || txt.length < 2) return;
    el.style.letterSpacing = '0px'; el.style.left = ''; el.style.transform = '';
    const pai = el.offsetParent || document.body;
    const base = pai.getBoundingClientRect().left;
    const largura = pai.clientWidth;
    const r = document.createRange();
    const letra = (i) => { r.setStart(txt, i); r.setEnd(txt, i + 1); return r.getBoundingClientRect(); };
    const n = txt.length;
    const caixa = el.getBoundingClientRect();
    const primeira = letra(0);
    const recuo = primeira.left - caixa.left;          // espaço antes da 1ª letra dentro da caixa
    // onde a 1ª letra fica: no lugar atual (centralizada) ou cortada pela fração pedida em data-inicio
    const posPrimeira = el.dataset.inicio ? -primeira.width * Number(el.dataset.inicio) : primeira.left - base;
    el.style.transform = 'none';
    el.style.left = (posPrimeira - recuo) + 'px';      // fixa a 1ª letra no mesmo lugar
    const ultima = letra(n - 1);
    const alvo = largura - ultima.width * 0.5;         // última letra metade visível
    const falta = alvo - (ultima.left - base);
    if (falta < 0) el.style.letterSpacing = (falta / (n - 1)) + 'px';
  }
  const ajustarTodos = () => fundos.forEach(ajustarFundo);
  if (fundos.length) {
    (document.fonts?.ready || Promise.resolve()).then(ajustarTodos);
    let espera;
    window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(ajustarTodos, 150); });
  }
}
