// Zine: livro com páginas que viram.
// Arraste para o lado (mouse ou dedo), deslize no trackpad, use as setas do teclado ou clique nas bordas.
{
  const livro = document.querySelector('[data-livro]');
  if (livro) {
    const paginas = [...livro.querySelectorAll('.pagina')];
    const pos = document.querySelector('.livro-pos');
    const total = paginas.length;

    // monta as folhas: cada folha tem frente (página ímpar, à direita) e verso (página par, à esquerda)
    const folhas = [];
    for (let i = 0; i < total; i += 2) {
      const f = document.createElement('div');
      f.className = 'folha';
      const frente = document.createElement('div');
      frente.className = 'lado frente';
      frente.append(...paginas[i].childNodes);
      const verso = document.createElement('div');
      verso.className = 'lado verso';
      if (paginas[i + 1]) verso.append(...paginas[i + 1].childNodes);
      f.append(frente, verso);
      livro.append(f);
      folhas.push(f);
    }
    const sombra = document.createElement('div');
    sombra.className = 'livro-sombra';
    livro.prepend(sombra);
    paginas.forEach((p) => p.remove());

    const L = folhas.length;
    let atual = 0; // quantas folhas já foram viradas

    function desenhar() {
      folhas.forEach((f, i) => {
        const virada = i < atual;
        f.style.transform = virada ? 'rotateY(-180deg)' : 'rotateY(0deg)';
        f.style.zIndex = virada ? i + 1 : L - i;
        f.style.setProperty('--sombra', 0);
      });
      livro.classList.toggle('fechado-ini', atual === 0);
      livro.classList.toggle('fechado-fim', atual === L && total % 2 === 0);
      // a sombra do livro acompanha só a parte aberta
      sombra.style.left = atual === 0 ? '50%' : '0';
      sombra.style.right = atual === L ? '50%' : '0';
      if (pos) {
        const d = pos.dataset;
        if (atual === 0) pos.textContent = d.capa;
        else if (atual === L) pos.textContent = total % 2 === 0 ? d.contra : `${d.pag} ${total}`;
        else pos.textContent = `${d.pags} ${atual * 2}–${atual * 2 + 1}`;
      }
    }

    function virar(dir) {
      const novo = Math.max(0, Math.min(L, atual + dir));
      if (novo === atual) return;
      atual = novo;
      desenhar();
    }

    // botões e teclado
    document.querySelectorAll('[data-virar]').forEach((b) => b.addEventListener('click', () => virar(Number(b.dataset.virar))));
    document.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); virar(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); virar(-1); }
    });

    // trackpad: deslizar para o lado
    let acumulado = 0, espera = false;
    livro.addEventListener('wheel', (e) => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!dx) return;
      e.preventDefault();
      if (espera) return;
      acumulado += dx;
      if (Math.abs(acumulado) > 45) {
        virar(Math.sign(acumulado));
        acumulado = 0; espera = true;
        setTimeout(() => { espera = false; }, 650);
      }
    }, { passive: false });

    // arrastar a página com o mouse ou o dedo
    let drag = null;
    livro.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const r = livro.getBoundingClientRect();
      const meio = r.left + r.width / 2; // a lombada
      const lado = e.clientX >= meio ? 1 : -1;
      const i = lado === 1 ? atual : atual - 1;
      if (i < 0 || i >= L) return;
      drag = { lado, i, x0: e.clientX, t0: performance.now(), w: r.width / 2, p: 0, moveu: false };
      folhas[i].classList.add('arrastando');
      folhas[i].style.zIndex = L + 2;
      livro.setPointerCapture(e.pointerId);
    });
    livro.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x0;
      if (Math.abs(dx) > 4) drag.moveu = true;
      drag.p = Math.max(0, Math.min(1, (drag.lado === 1 ? -dx : dx) / (drag.w * 1.4)));
      const ang = drag.lado === 1 ? -180 * drag.p : -180 + 180 * drag.p;
      const f = folhas[drag.i];
      f.style.transform = `rotateY(${ang}deg)`;
      f.style.setProperty('--sombra', (Math.sin(drag.p * Math.PI) * 0.28).toFixed(3));
    });
    const soltar = (e) => {
      if (!drag) return;
      const f = folhas[drag.i];
      f.classList.remove('arrastando');
      const rapido = drag.moveu && performance.now() - drag.t0 < 260 && drag.p > 0.08;
      const completa = !drag.moveu || drag.p > 0.32 || rapido;
      const lado = drag.lado;
      drag = null;
      if (e && livro.hasPointerCapture?.(e.pointerId)) livro.releasePointerCapture(e.pointerId);
      if (completa) virar(lado); else desenhar();
    };
    livro.addEventListener('pointerup', soltar);
    livro.addEventListener('pointercancel', () => { if (drag) { folhas[drag.i].classList.remove('arrastando'); drag = null; desenhar(); } });

    desenhar();
  }
}
