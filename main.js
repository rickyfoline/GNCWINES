import * as THREE from 'three';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
import { RANGE, makeBottle, paintBottle, loadRealBottles, setBottleEnv } from './bottle.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- content ---------- */
const WINES = {
  papaluas: { name: 'Papaluas Branco Reserva', order: 'papaluasReserva', grapes: 'Branco Reserva 2024 · DOC Alentejo · 12,4%', notes: 'Há luas que se contemplam. Outras, saboreiam-se. Roupeiro e Arinto colhidos de noite, prata no Concours Mondial de Bruxelles 2026.', bars: [.55, .1, .75, .7], temp: 'servir a 8 °C', img: 'img/g/papaluas-reserva.webp' },
  sacrificio: { name: 'Sacrifício Tinto Grande Reserva', order: 'sacrificioTinto', grapes: 'Tinto Grande Reserva 2019 · Península de Setúbal · 15,3%', notes: 'Nasce de um projeto pessoal e homenageia as conquistas alcançadas. Touriga Nacional e Syrah, 12 meses em carvalho francês.', bars: [.9, .75, .6, .8], temp: 'servir a 18 °C', img: 'img/g/sacrificio-tinto.webp' },
  ostium: { name: 'Ostium Tinto', order: 'ostiumTinto', grapes: 'Tinto Colheita Selecionada 2024 · DOC Alentejo · 14%', notes: 'Ostium é a palavra romana para portal. Quatro castas do Alentejo, rubi intenso, fruta vermelha e taninos macios.', bars: [.7, .5, .5, .85], temp: 'servir a 18 °C', img: 'img/c/ostium.webp' },
};
const DISHES = [
  ['papaluas', 'A frescura do branco corta a gordura do pirão e aguenta o tempero do caranguejo.'],
  ['papaluas', 'Peixe, leite de coco e coentro pedem um branco fresco, com acidez. É o Papaluas.'],
  ['sacrificio', 'O sal da carne de sol encontra um tinto de estrutura, e a manteiga de garrafa fecha o par.'],
  ['ostium', 'Feijão, queijo coalho e nata pedem um tinto generoso, mas de taninos macios. O Ostium tem a medida certa.'],
  ['papaluas', 'Queijo coalho tostado e um branco a 8 °C. Salgado com fresco, como uma tarde na Beira-Mar.'],
  ['sacrificio', 'Gordura na brasa e um tinto de 15% com 12 meses de carvalho: o par mais simples do churrasco.'],
];

/* ---------- UI ---------- */
const nav = $('.nav');
const cellar = $('#vinhos');
const navObs = () => {
  const y = 40;
  const onLight = $$('.light, .places, .cellar:not([data-wine=papaluas])').some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
  nav.classList.toggle('on-light', onLight);
  nav.classList.toggle('solid', !onLight && scrollY > innerHeight * 0.6);
};
{
  const btn = $('.menu-btn');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Fechar' : 'Menu';
  });
  $$('#menu a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu';
  }));
  addEventListener('scroll', navObs, { passive: true }); navObs();

  // form
  const form = $('#form'), status = $('.status', form);
  form.addEventListener('submit', e => {
    e.preventDefault();
    $$('.err', form).forEach(x => x.remove());
    let ok = true;
    for (const [id, msg] of [['f-nome', 'Escreva seu nome.'], ['f-email', 'Escreva um e-mail válido, por exemplo nome@dominio.com.br.'], ['f-data', 'Escolha a data.']]) {
      const f = $('#' + id);
      const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      if (bad) { ok = false; const p = document.createElement('p'); p.className = 'err'; p.id = id + '-err'; p.textContent = msg; f.after(p); f.setAttribute('aria-describedby', p.id); }
    }
    status.textContent = ok ? 'Pedido pronto. Este site é um modelo, então nada foi enviado ainda.' : '';
    if (!ok) $('[aria-invalid=true]', form).focus();
  });
  const d = $('#f-data'); const t = new Date(); t.setDate(t.getDate() + 1);
  d.min = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  document.addEventListener('click', e => { const a = e.target.closest('[data-order]'); if (a) $('#f-exp').value = a.dataset.order; });

  // compare slider
  const cmp = $('.compare'), rng = $('input', cmp);
  rng.addEventListener('input', () => cmp.style.setProperty('--x', rng.value + '%'));
}

/* ---------- wine selector (tabs) ---------- */
let setBottle = null; // filled by the 3D, when there is one
function selectWine(key, from) {
  const w = WINES[key];
  // tabs
  $$('.tabs [role=tab]').forEach(b => { const on = b.dataset.wine === key; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  $('#p-wine').setAttribute('aria-labelledby', 't-' + key);
  cellar.dataset.wine = key;
  $$('.glass-shot img').forEach(i => i.classList.toggle('on', i.dataset.for === key));
  const panel = $('#p-wine');
  const fill = () => {
    $('.w-grapes', panel).textContent = w.grapes;
    $('.w-notes', panel).textContent = w.notes;
    $$('.bars span', panel).forEach((s, i) => s.style.setProperty('--v', w.bars[i]));
    $('.w-price', panel).innerHTML = `<span>Sob consulta</span><small>${w.temp}</small>`;
    $('[data-order]', panel).dataset.order = w.order;
    panel.classList.remove('swap');
  };
  if (reduce) fill(); else { panel.classList.add('swap'); setTimeout(fill, 220); }
  // hero swatches
  $$('.swatches [role=radio]').forEach(b => b.setAttribute('aria-checked', b.dataset.wine === key));
  if (setBottle && from !== 'bottle') setBottle(key);
  navObs();
}
{
  const tabs = $$('.tabs [role=tab]');
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => selectWine(b.dataset.wine));
    b.addEventListener('keydown', e => {
      const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
      const n = tabs[(i + k + tabs.length) % tabs.length]; n.focus(); selectWine(n.dataset.wine);
    });
  });
  const sw = $$('.swatches [role=radio]');
  sw.forEach((b, i) => {
    b.addEventListener('click', () => selectWine(b.dataset.wine));
    b.addEventListener('keydown', e => {
      const k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!k) return;
      e.preventDefault(); const n = sw[(i + k + sw.length) % sw.length]; n.focus(); selectWine(n.dataset.wine);
    });
  });
  sw.forEach(b => b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1);
}

/* ---------- harmonizador ---------- */
{
  const btns = $$('.dishes [role=radio]'), card = $('.pair');
  const pick = i => {
    const [key, why] = DISHES[i], w = WINES[key];
    btns.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; });
    const fill = () => {
      $('.pair-shot img', card).src = w.img;
      $('.pair-name', card).textContent = w.name;
      $('.pair-why', card).textContent = why;
      $('[data-order]', card).dataset.order = w.order;
      card.classList.remove('swap');
    };
    if (reduce) fill(); else { card.classList.add('swap'); setTimeout(fill, 260); }
  };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => pick(i));
    b.addEventListener('keydown', e => {
      const k = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
      e.preventDefault(); const n = (i + k + btns.length) % btns.length; btns[n].focus(); pick(n);
    });
  });
  btns.forEach((b, k) => b.tabIndex = k === 0 ? 0 : -1);
}

/* ---------- smooth scroll ---------- */
gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const el = $(id); if (!el) return; e.preventDefault(); lenis.scrollTo(el, { offset: id === '#tour' ? innerHeight * 0.5 : 0, duration: 1.4 });
  }));
}

/* ---------- catálogo ---------- */
// Dados da brochura da GNC (Gonçalo Carapeto Wines). Preços: sob consulta, à espera do cliente.
const AW = {
  bwc26: { metal: 'grand', top: 'Grande Ouro', main: 'Brazil Wine Challenge', short: 'Brasil', sub: '2026' },
  cmb26m: { metal: 'gold', top: 'CMB Merit', main: 'Concours Mondial de Bruxelles', short: '87,9', sub: '2026' },
  cmb26: { img: 'img/g/medalha-cmb-2026.webp', metal: 'silver', top: 'Prata', main: 'Concours Mondial de Bruxelles', short: 'Bruxelas', sub: '2026' },
  bwc24: { metal: 'gold', top: 'Ouro', main: 'Brazil Wine Challenge', short: 'Brasil', sub: '2024' },
  cmb23: { img: 'img/g/medalha-cmb-2023.webp', metal: 'silver', top: 'Prata', main: 'Concours Mondial de Bruxelles', short: 'Bruxelas', sub: '2023' },
  vps22: { metal: 'gold', top: 'Ouro', main: 'Concurso Vinhos da Península de Setúbal', short: 'Setúbal', sub: '2022' },
  vps21: { metal: 'silver', top: 'Prata', main: 'Concurso Vinhos da Península de Setúbal', short: 'Setúbal', sub: '2021' },
  bwc20: { metal: 'gold', top: 'Ouro', main: 'Brazil Wine Challenge', short: 'Brasil', sub: '2020' },
};
const AWARDS = [
  ['bwc26', 'Sacrifício Branco Grande Reserva 2024'],
  ['cmb26', 'Papaluas Branco Reserva 2024'],
  ['cmb26m', 'Sacrifício Branco Grande Reserva 2024 · 87,9 pontos'],
  ['bwc24', 'Papaluas Tinto 2021'],
  ['cmb23', 'Sacrifício Branco Grande Reserva 2021'],
  ['vps22', 'Sacrifício Branco Grande Reserva, Antão Vaz'],
  ['vps21', 'Sacrifício Tinto Grande Reserva 2019'],
  ['bwc20', 'Sacrifício Tinto Grande Escolha 2017'],
];
const CATALOG = [
  { k: 'papaluasTinto', name: 'Papaluas Tinto', sub: 'Colheita Selecionada', type: 'tinto', year: '2024', region: 'DOC Alentejo', tone: '#2347b8', toneD: '#0e1d52', seal: null,
    notes: 'Granada, fruta vermelha e preta, taninos macios. Um tinto de luar sereno.', bars: [.75, .55, .5, .85],
    spec: { Castas: 'Aragonez, Alicante Bouschet', Região: 'DOC Alentejo', Solo: 'Argiloso granítico', Vindima: 'Noturna, rematada à mão', Vinificação: 'Maceração pré-fermentativa de 48 h', Estágio: '10 meses em carvalho francês', Álcool: '14,0% vol', 'Acidez total': '5,0 g/L', pH: '3,74', Açúcares: '0,9 g/L', Servir: '18 °C', Harmonização: 'Caça, carnes vermelhas, queijos fortes' } },
  { k: 'papaluasReserva', name: 'Papaluas Branco', sub: 'Reserva', type: 'branco', year: '2024', region: 'DOC Alentejo', tone: '#0f7a52', toneD: '#0a3a2a', seal: AW.cmb26,
    notes: 'Amarelo citrino e uma brisa do mar no nariz. Prata em Bruxelas, 2026.', bars: [.55, .1, .75, .7],
    spec: { Castas: 'Roupeiro, Arinto', Região: 'DOC Alentejo', Vindima: 'Mecânica, noturna', Vinificação: 'Fermentação em inox', Estágio: '2 meses em carvalho francês', Álcool: '12,4% vol', 'Acidez total': '5,1 g/L', pH: '3,25', Açúcares: '0,8 g/L', Servir: '8 °C', Harmonização: 'Peixe, queijos fortes' } },
  { k: 'papaluasSuperior', name: 'Papaluas Branco', sub: 'Superior', type: 'branco', year: '2023', region: 'Alentejo', tone: '#1d6b4f', toneD: '#0b2f24', seal: null,
    notes: 'Do ano seco e quente de 2023: vinha de sequeiro aos pés de Monsaraz, vindima antecipada e um breve contacto com as películas.', bars: [.65, .15, .8, .65],
    spec: { Castas: 'Roupeiro, Arinto', Região: 'Alentejo, Monsaraz', Vinha: 'Tradicional, de sequeiro', Vindima: 'Antecipada', Vinificação: 'Breve contacto pelicular', Estágio: '2 meses em barrica', Álcool: '13,4% vol', 'Acidez total': '6,0 g/L', pH: '3,35', Açúcares: '1,1 g/L', Servir: '8 °C' } },
  { k: 'sacrificioTinto', name: 'Sacrifício Tinto', sub: 'Grande Reserva', type: 'tinto', year: '2019', region: 'Península de Setúbal', tone: '#c25a2a', toneD: '#4a1c0c', seal: AW.vps21,
    notes: 'Nasce de um projeto pessoal e homenageia as conquistas alcançadas. 18,5 pontos na Revista Paixão pelo Vinho.', bars: [.9, .75, .6, .8],
    spec: { Castas: 'Touriga Nacional, Syrah', Região: 'Vinho Regional Península de Setúbal', Solo: 'Argila e arenito calcário', Vindima: 'Manual, de manhã', Vinificação: 'Maceração de 72 h', Estágio: '12 meses em carvalho francês', Álcool: '15,3% vol', 'Acidez total': '6,4 g/L', pH: '3,70', Açúcares: '0,6 g/L', Servir: '18 °C' } },
  { k: 'sacrificioBranco', name: 'Sacrifício Branco', sub: 'Grande Reserva', type: 'branco', year: '2024', region: 'Península de Setúbal', tone: '#9db86a', toneD: '#34421f', seal: AW.bwc26,
    notes: 'Damasco, pera e citrinos; boca fresca e complexa. Grande Ouro no Brazil Wine Challenge 2026 e CMB Merit em Bruxelas, com 87,9 pontos.', bars: [.7, .15, .65, .7],
    spec: { Castas: 'Antão Vaz', Região: 'Vinho Regional Península de Setúbal', Solo: 'Arenito calcário', Vinificação: 'Fermentação em inox', Estágio: '6 meses em carvalho francês', Álcool: '13,5% vol', 'Acidez total': '5,7 g/L', pH: '3,30', Açúcares: '3,1 g/L', Servir: '10 °C' } },
  { k: 'ostiumBranco', name: 'Ostium Branco', sub: 'Reserva', type: 'branco', year: '2024', region: 'DOC Alentejo', tone: '#3f8a6a', toneD: '#16302a', seal: null,
    notes: 'Ostium é a palavra romana para portal. Maçã verde e abacaxi, para pratos exóticos e mediterrâneos.', bars: [.5, .1, .7, .8],
    spec: { Castas: 'Antão Vaz, Arinto', Região: 'DOC Alentejo', Estágio: '2 meses em barrica', Álcool: '12,3% vol', 'Acidez total': '5,0 g/L', pH: '3,30', Açúcares: '1,9 g/L', Servir: '8 °C', Harmonização: 'Pratos exóticos e mediterrâneos' } },
  { k: 'ostiumTinto', name: 'Ostium Tinto', sub: 'Colheita Selecionada', type: 'tinto', year: '2024', region: 'DOC Alentejo', tone: '#3a52b0', toneD: '#141a33', seal: null,
    notes: 'Rubi intenso, fruta vermelha e taninos macios. Quatro castas do Alentejo num tinto aberto e generoso.', bars: [.7, .5, .5, .85],
    spec: { Castas: 'Aragonez, Alicante Bouschet, Trincadeira, Moreto', Região: 'DOC Alentejo', Vinificação: 'Maceração pré-fermentativa de 48 h', Estágio: '10 meses em carvalho francês', Álcool: '14,0% vol', 'Acidez total': '5,0 g/L', pH: '3,76', Açúcares: '0,9 g/L', Servir: '18 °C' } },
];
const TYPE = { tinto: 'Tinto', branco: 'Branco' };
let sealN = 0;
const METAL = { gold: ['#f3dc94', '#c9a45c', '#8a6a2a'], grand: ['#fff1b8', '#e0b443', '#7a5512'], silver: ['#f1f3f5', '#b9c0c7', '#6e767e'] };
function sealHTML(s, extra = '') {
  if (!s) return `<div class="${extra} seal empty" title="Espaço para selo de conquista"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 5" class="ring"/></svg><b>Espaço para selo</b></div>`;
  if (s.img) return `<div class="${extra} seal real"><img src="${s.img}" alt="Medalha: ${s.top}, ${s.main} ${s.sub}" width="240" height="224"></div>`;
  const g = METAL[s.metal];
  const id = 'sg' + (sealN++);
  const dots = Array.from({ length: 24 }, (_, i) => `<circle cx="${(50 + 46 * Math.cos(i / 24 * 6.283)).toFixed(1)}" cy="${(50 + 46 * Math.sin(i / 24 * 6.283)).toFixed(1)}" r="4.2" fill="${g[1]}"/>`).join('');
  return `<div class="${extra} seal ${s.metal === 'silver' ? 'silver' : 'gold'} shine" role="img" aria-label="Selo: ${s.top}, ${s.main} ${s.sub}"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="${id}" cx="35%" cy="30%"><stop offset="0" stop-color="${g[0]}"/><stop offset=".6" stop-color="${g[1]}"/><stop offset="1" stop-color="${g[2]}"/></radialGradient></defs><g class="ring">${dots}</g><circle cx="50" cy="50" r="44" fill="url(#${id})"/><circle cx="50" cy="50" r="38" fill="none" stroke="${g[2]}" stroke-width=".8" opacity=".6"/></svg><b>${s.top}<em>${s.short}</em>${s.sub}</b></div>`;
}
/* parede de prêmios */
{
  const grid = $('#aw-grid');
  grid.innerHTML = AWARDS.map(([a, wine], i) => { const s = AW[a]; return `<li class="aw" style="--i:${i}">${sealHTML(s, 'aw-seal')}<div><p class="aw-k">${s.top} · ${s.sub}</p><h3>${s.main}</h3><p class="aw-w">${wine}</p></div></li>`; }).join('')
    + `<li class="aw aw-press" style="--i:8"><p class="aw-score">18,5<small>pontos</small></p><div><p class="aw-k">Crítica · 2022</p><h3>Revista Paixão pelo Vinho</h3><p class="aw-w">Sacrifício Tinto Grande Reserva 2019 · <a href="https://revistapaixaopelovinho.com/sacrificio/" target="_blank" rel="noopener">ler a crítica</a></p></div></li>`;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.2 });
  $$('.aw', grid).forEach(c => io.observe(c));
}
/* vídeos: carregam e tocam só quando estão na tela */
{
  const vids = $$('.reel video'), tgl = $('.reel-toggle');
  let paused = reduce;
  const sync = () => { tgl.setAttribute('aria-pressed', paused); tgl.textContent = paused ? 'Tocar vídeos' : 'Pausar vídeos'; };
  const vio2 = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!paused) v.play().catch(() => {}); } else v.pause();
  }), { threshold: 0.25 });
  vids.forEach(v => vio2.observe(v));
  tgl.addEventListener('click', () => { paused = !paused; vids.forEach(v => { if (paused) v.pause(); else { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } }); sync(); });
  sync();
}
{
  const grid = $('#cat-grid');
  grid.innerHTML = CATALOG.map((w, i) => `<li class="wcard" data-type="${w.type}" style="--i:${i};--tone:${w.tone}">
    <button type="button" data-k="${i}" aria-haspopup="dialog">
      <div class="wc-stage">${sealHTML(w.seal)}<img src="img/cat/${w.k}.webp" alt="Garrafa de ${w.name} ${w.sub} ${w.year}" loading="lazy"></div>
      <div class="wc-body"><h3>${w.name} <small>${w.sub}</small></h3><span class="wc-price">${w.year}</span><p class="wc-meta">${TYPE[w.type]} · ${w.region}</p><span class="wc-more">Ver ficha técnica <i>→</i></span></div>
    </button></li>`).join('');
  const cards = $$('.wcard', grid);
  // cards rise in, one after another, when the grid comes into view
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  cards.forEach(c => io.observe(c));

  // filters: the grid reflows with a view transition where the browser has one
  const fbtn = $$('.filters button');
  fbtn.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f;
    fbtn.forEach(x => x.setAttribute('aria-pressed', x === b));
    cards.forEach((c, i) => { c.style.viewTransitionName = 'wc' + i; c.style.setProperty('--i', 0); c.classList.add('in'); });
    const apply = () => cards.forEach(c => c.classList.toggle('out', f !== 'all' && c.dataset.type !== f));
    if (document.startViewTransition && !reduce) document.startViewTransition(apply); else apply();
  }));

  // ficha técnica
  const sheet = $('#sheet');
  let cur = 0;
  const fill = i => {
    const w = CATALOG[i]; cur = i;
    sheet.style.setProperty('--tone', w.tone); sheet.style.setProperty('--tone-d', w.toneD);
    const img = $('.sh-bottle', sheet); img.src = `img/cat/${w.k}.webp`; img.alt = `Garrafa de ${w.name} ${w.sub} ${w.year}`;
    $('.sh-seal', sheet).outerHTML = sealHTML(w.seal, 'sh-seal');
    $('.sh-kicker', sheet).textContent = `${TYPE[w.type]} · ${w.sub} · ${w.year}`;
    $('#sh-name').textContent = `${w.name} ${w.year}`;
    $('.sh-notes', sheet).textContent = w.notes;
    $$('.sh-bars span', sheet).forEach((s, k) => s.style.setProperty('--v', w.bars[k]));
    $('.spec', sheet).innerHTML = Object.entries(w.spec).map(([dt, dd], k) => `<div style="--i:${k}"${dt === 'Harmonização' ? ' class="wide"' : ''}><dt>${dt}</dt><dd>${dd}</dd></div>`).join('');
    $('.sh-foot [data-order]', sheet).dataset.order = w.k;
    // replay the entrance animations
    for (const el of [img, $('.sh-seal', sheet)]) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  };
  const step = d => {
    const vis = CATALOG.map((_, i) => i).filter(i => !cards[i].classList.contains('out'));
    const n = vis[(vis.indexOf(cur) + d + vis.length) % vis.length];
    if (reduce) { fill(n); return; }
    sheet.classList.add('swap'); setTimeout(() => { fill(n); sheet.classList.remove('swap'); }, 200);
  };
  let opener = null;
  grid.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; opener = b; fill(+b.dataset.k); sheet.showModal(); if (lenis) lenis.stop(); });
  sheet.addEventListener('close', () => { if (lenis) lenis.start(); if (opener) opener.focus(); });
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  $('.sh-close', sheet).addEventListener('click', () => sheet.close());
  $('.sh-prev', sheet).addEventListener('click', () => step(-1));
  $('.sh-next', sheet).addEventListener('click', () => step(1));
  sheet.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  $('.sh-foot .btn', sheet).addEventListener('click', e => {
    e.preventDefault(); $('#f-exp').value = e.currentTarget.dataset.order; sheet.close();
    const el = $('#encomendar'); if (lenis) lenis.scrollTo(el, { duration: 1.2 }); else el.scrollIntoView();
  });
}

/* scenery photo per chapter */
const scenery = $$('.scenery img');
const showScene = i => scenery.forEach(im => im.classList.toggle('on', +im.dataset.i === i));

/* ---------- 3D bottle ---------- */
function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = studio; setBottleEnv(studio);
  new THREE.TextureLoader().load('tex/venice.jpg', h => { h.mapping = THREE.EquirectangularReflectionMapping; h.colorSpace = THREE.SRGBColorSpace; scene.environment = pmrem.fromEquirectangular(h).texture; scene.environmentIntensity = 1.6; h.dispose(); });

  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const key = new THREE.DirectionalLight(0xffe2c4, 2.4); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffa060, 1.8); rim.position.set(-4, 2, -3); scene.add(rim);
  scene.add(new THREE.AmbientLight(0x3a1a1e, 0.6));

  const world = new THREE.Group(); scene.add(world);
  const bottle = makeBottle(); world.add(bottle);
  const { glass, liquid, cork, capsule, label } = bottle.userData;

  // grapes
  const v0 = new THREE.Vector3();
  const N = 86, grapeGeo = new THREE.SphereGeometry(1, 24, 16);
  const grapeMat = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.5, sheen: 1, sheenRoughness: 0.6 });
  const grapes = new THREE.InstancedMesh(grapeGeo, grapeMat, N);
  const G = [];
  for (let i = 0; i < N; i++) {
    const t = i / N, y = 1.95 - t * 1.55 + (Math.random() - 0.5) * 0.08;
    const r = 0.5 * Math.pow(1 - t, 0.75) + 0.06, a = i * 2.399 + Math.random() * 0.4, rr = r * Math.sqrt(0.35 + Math.random() * 0.65);
    G.push({ home: new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), s: 0.105 + Math.random() * 0.03, d: Math.random() });
  }
  const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.85, 0), new THREE.Vector3(0.05, 2.15, 0), new THREE.Vector3(-0.08, 2.4, 0.02)]), 20, 0.028, 8), new THREE.MeshStandardMaterial({ color: 0x5b4a2a, roughness: 0.8 }));
  world.add(grapes, stem);

  // fermentation: bubbles rising from the must, held in a clay talha
  const B = 110, bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0xffe3d6, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.85 }), B);
  const BB = Array.from({ length: B }, () => ({ x: (Math.random() - 0.5) * 0.55, z: (Math.random() - 0.5) * 0.55, y: Math.random(), v: 0.15 + Math.random() * 0.35, s: 0.012 + Math.random() * 0.03 }));
  world.add(bubbles);
  const mustMat = new THREE.MeshPhysicalMaterial({ roughness: 0.22, transmission: 0.45, thickness: 1, attenuationDistance: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 0.55 });
  const must = new THREE.Mesh(new THREE.SphereGeometry(0.5, 96, 64), mustMat);
  { const pa = must.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v0.fromBufferAttribute(pa, i); const n = 1 + Math.sin(v0.x * 7) * Math.sin(v0.y * 6) * 0.035 + Math.sin(v0.z * 9 + v0.y * 4) * 0.025; v0.multiplyScalar(n); pa.setXYZ(i, v0.x, v0.y, v0.z); } must.geometry.computeVertexNormals(); }
  must.position.set(0, 1.05, 0); world.add(must);
  // the talha: a clay amphora that rises around the must
  const tp = [[0.001, -0.15], [0.18, -0.14], [0.34, 0.05], [0.62, 0.55], [0.78, 1.05], [0.76, 1.55], [0.6, 2.0], [0.36, 2.3], [0.3, 2.42], [0.36, 2.48], [0.34, 2.54], [0.26, 2.5]];
  const talhaShape = new THREE.SplineCurve(tp.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60);
  const talha = new THREE.Mesh(new THREE.LatheGeometry(talhaShape, 64, Math.PI * 0.5, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xc9ced6, metalness: 0.85, roughness: 0.3, clearcoat: 0.3, side: THREE.DoubleSide, transparent: true }));
  { const pa = talha.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v0.fromBufferAttribute(pa, i); const n = 1 + Math.sin(v0.y * 23) * 0.004 + Math.sin(Math.atan2(v0.z, v0.x) * 9 + v0.y * 3) * 0.006; pa.setXYZ(i, v0.x * n, v0.y, v0.z * n); } talha.geometry.computeVertexNormals(); }
  talha.position.y = -0.1; world.add(talha);
  // barrel staves
  const wood = new THREE.TextureLoader().load('tex/wood-512.jpg'); wood.colorSpace = THREE.SRGBColorSpace; wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(0.3, 1.4);
  const woodMat = new THREE.MeshStandardMaterial({ map: wood, color: 0xb98a63, roughness: 0.7, side: THREE.DoubleSide });
  const bp = [[0.62, -0.05], [0.7, 0.45], [0.74, 1.05], [0.7, 1.65], [0.62, 2.15]].map(([x, y]) => new THREE.Vector2(x, y));
  const S = 20, staves = [];
  for (let i = 0; i < S; i++) {
    const phi = (i / S) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.LatheGeometry(bp, 4, phi, (Math.PI * 2 / S) * 0.93), woodMat);
    m.userData = { out: new THREE.Vector3(Math.sin(phi + Math.PI / S), 0, Math.cos(phi + Math.PI / S)), spin: (Math.random() - 0.5) * 2 };
    staves.push(m); world.add(m);
  }
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0x2b2522, metalness: 0.8, roughness: 0.45 });
  const hoops = [0.2, 0.62, 1.48, 1.9].map(y => { const h = new THREE.Mesh(new THREE.TorusGeometry(y < 0.4 || y > 1.7 ? 0.655 : 0.725, 0.022, 8, 80), hoopMat); h.rotation.x = Math.PI / 2; h.position.y = y; world.add(h); return h; });

  /* wine look: colours and label per wine */
  const labels = {};
  const col = new THREE.Color();
  function paint(k) {
    const o = RANGE[k];
    paintBottle(bottle, k, labels);
    grapeMat.color.set(o.grape); grapeMat.sheenColor = new THREE.Color(o.sheen);
    mustMat.color.set(o.must); mustMat.attenuationColor = new THREE.Color(o.must);
  }
  paint('papaluas');
  // swap: the wine drains, the bottle turns once, and refills in the new colour
  const fx = { dip: 0, turn: 0 };
  let current = 'papaluas';
  loadRealBottles(k => { if (k === current) paint(k); });
  setBottle = k => {
    if (k === current) return; current = k;
    if (reduce) { paint(k); return; }
    gsap.killTweensOf(fx);
    gsap.timeline()
      .to(fx, { dip: 1, duration: 0.35, ease: 'power2.in' })
      .add(() => paint(k))
      .to(fx, { dip: 0, duration: 0.7, ease: 'power3.out' });
    gsap.to(fx, { turn: Math.round(fx.turn) + 1, duration: 1.1, ease: 'power3.inOut' });
  };

  /* pointer: drag turns the bottle with a little momentum; hover tilts it */
  const P = { rot: 0, vel: 0, down: false, lx: 0, tx: 0, ty: 0, x: 0, y: 0 };
  canvas.addEventListener('pointerdown', e => { P.down = true; P.lx = e.clientX; P.vel = 0; canvas.classList.add('drag'); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!P.down) return; const dx = e.clientX - P.lx; P.lx = e.clientX; P.rot += dx * 0.008; P.vel = dx * 0.008; });
  const up = () => { P.down = false; canvas.classList.remove('drag'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  addEventListener('pointermove', e => { P.tx = e.clientX / innerWidth * 2 - 1; P.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  /* state driven by the scroll timeline */
  const s = { cap: 0, cork: 0, label: 0, glass: 0, liquid: 1, grape: 0, split: 0, ferment: 0, must: 0, talha: 0, barrel: 0, spin: 0, zoom: 0 };
  const tl = gsap.timeline(); tl.to({}, { duration: 1 });
  const inner = gsap.timeline({ defaults: { ease: 'power2.inOut', duration: 0.65 } });
  inner.to(s, { cap: 1, cork: 1, spin: 0.15 }, 0.1)                                              // 1 fecho
    .to(s, { label: 1, spin: 0.3 }, 1.1)                                                       // 2 rótulo
    .to(s, { glass: 1, cap: 2, cork: 2, label: 2, liquid: 0, zoom: 0.35 }, 2.05)
    .to(s, { grape: 1 }, 2.25)                                                                 // 3 uvas
    .to(s, { split: 1, must: 1, ferment: 1, talha: 1, zoom: 0.15 }, 3.1)                       // 4 talha
    .to(s, { talha: 0, barrel: 1, ferment: 0.4, zoom: 0.05, spin: 1 }, 4.1)                    // 5 barrica
    .to(s, { barrel: 2, ferment: 0, must: 0, liquid: 1, glass: 0, zoom: 0, spin: 2 }, 5.05)
    .to(s, { label: 0, cork: 0, cap: 0, split: 0, grape: 0 }, 5.3)                             // 6 garrafa
    .to({}, { duration: 0.5 });
  tl.add(inner, 1);

  const steps = $$('.step'), railItems = $$('.rail li'), rail = $('.rail'), hint = $('.hint');
  let cur = 0;
  ScrollTrigger.create({
    trigger: '#inicio', start: 'top top', endTrigger: '#tour', end: 'bottom bottom', scrub: reduce ? true : 0.8, animation: tl,
    onUpdate(self) {
      const t = self.progress * tl.duration();
      const marks = [1.3, 2.25, 3.25, 4.25, 5.25, 6.25];
      let i = 0; marks.forEach((m, k) => { if (t >= m) i = k + 1; });
      if (i !== cur) {
        steps.forEach(el => el.classList.toggle('is-on', +el.dataset.step === i));
        railItems.forEach((el, k) => el.classList.toggle('on', k === i - 1));
        showScene(i); cur = i;
      }
      rail.classList.toggle('show', i > 0);
      hint.style.opacity = self.progress > 0.02 ? 0 : 1;
    }
  });

  const Y = new THREE.Vector3(0, 1, 0), CENTER = new THREE.Vector3(0, 1.05, 0);
  const clamp01 = v => Math.min(1, Math.max(0, v));
  const ease = v => v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  let wide = true;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; wide = w > 760;
    cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let visible = true; const seen = new Map();
  const vio = new IntersectionObserver(es => { es.forEach(e => seen.set(e.target, e.isIntersecting)); visible = [...seen.values()].some(Boolean); });
  vio.observe($('#inicio')); vio.observe($('#tour'));

  const clock = new THREE.Clock();
  let idle = 0, glOn = false;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (visible) {
      if (!reduce) idle += dt;
      // momentum after a drag, easing back to rest
      if (!P.down) { P.rot += P.vel; P.vel *= 0.94; }
      P.x += (P.tx - P.x) * 0.05; P.y += (P.ty - P.y) * 0.05;

      world.position.set(wide ? 1.15 : 0, wide ? -1.55 : -0.2, 0);
      const z = (wide ? 10 : 13.5) - s.zoom * 2.4;
      cam.position.set(reduce ? 0 : P.x * 0.25, 0.15 - (reduce ? 0 : P.y * 0.15), z); cam.lookAt(0, wide ? 0 : 0.35, 0);
      world.rotation.y = (s.spin + fx.turn * 2) * Math.PI + P.rot + Math.sin(idle * 0.4) * 0.12;
      world.rotation.z = Math.sin(idle * 0.3) * 0.02 - (reduce ? 0 : P.x * 0.04);
      world.rotation.x = reduce ? 0 : P.y * 0.05;

      const ry = world.rotation.y;
      const toLocal = (o, x, y, z) => { v3.set(x, 0, z).applyAxisAngle(Y, -ry); o.position.set(v3.x, y, v3.z); };
      const c1 = ease(clamp01(s.cap)), c2 = ease(clamp01(s.cap - 1));
      toLocal(capsule, c1 * 0.7 + c2 * 2.4, c1 * 0.7 + c2 * 1.4, c1 * 0.3);
      capsule.rotation.z = -c1 * 0.55 - c2 * 0.5; capsule.visible = c2 < 0.98;
      const k1 = ease(clamp01(s.cork)), k2 = ease(clamp01(s.cork - 1));
      toLocal(cork, -k1 * 0.55 - k2 * 2.4, 2.76 + k1 * 0.75 + k2 * 1.0, k1 * 0.3);
      cork.rotation.z = k1 * 0.35 + k2 * 0.6; cork.visible = k2 < 0.98;

      const L1 = ease(clamp01(s.label)), L2 = ease(clamp01(s.label - 1));
      toLocal(label, -L1 * 1.45 - L2 * 2.2, label.userData.y0 + L1 * 0.15 + L2 * 0.6, L1 * 0.7);
      label.rotation.y = -ry * L1 + L1 * 0.35;
      label.scale.setScalar(1 + L1 * 0.3);
      label.material.opacity = 1 - L2; label.visible = L2 < 0.98;

      const gq = ease(clamp01(s.glass));
      glass.position.set(0, gq * 3.2, 0); glass.scale.setScalar(1 + gq * 0.15);
      glass.material.opacity = 1 - gq; glass.visible = gq < 0.9;
      if (glass.userData.real) glass.material.transparent = gq > 0.001;

      const lq = clamp01(s.liquid) * (1 - fx.dip * 0.92);
      const sxz = liquid.userData.sxz || 1; liquid.scale.set(sxz, Math.max(lq, 0.001), sxz); liquid.visible = lq > 0.02 && !glass.userData.real;

      const mu = ease(clamp01(s.must));
      must.scale.setScalar(Math.max(mu * (1 + Math.sin(idle * 1.6) * 0.03), 0.0001));
      must.rotation.y = idle * 0.3; must.visible = mu > 0.01;

      // the talha rises from below and faces the camera as a cut-away
      const ta = ease(clamp01(s.talha));
      talha.visible = ta > 0.01;
      talha.position.y = -0.1 - (1 - ta) * 1.6;
      talha.rotation.y = -ry;
      talha.scale.setScalar(0.9 + ta * 0.1);
      talha.material.opacity = ta;

      const gr = clamp01(s.grape), sp = clamp01(s.split);
      for (let i = 0; i < N; i++) {
        const o = G[i];
        const appear = ease(clamp01(gr * 1.7 - o.d * 0.7));
        const burst = ease(clamp01(sp * 1.5 - o.d * 0.5));
        v3.copy(o.home).lerp(CENTER, burst * 0.85);
        v3.y += Math.sin(idle * 1.2 + i) * 0.008;
        sc.setScalar(Math.max(o.s * appear * (1 - burst), 0.0001));
        m4.compose(v3, q, sc); grapes.setMatrixAt(i, m4);
      }
      grapes.instanceMatrix.needsUpdate = true; grapes.visible = gr > 0.01 && sp < 0.99;
      stem.visible = gr > 0.2 && sp < 0.6; stem.scale.setScalar(Math.max(clamp01(gr * 1.4) * (1 - sp), 0.0001));

      const fe = clamp01(s.ferment);
      for (let i = 0; i < B; i++) {
        const b = BB[i]; if (!reduce) b.y = (b.y + dt * b.v * (0.35 + fe)) % 1;
        v3.set(b.x * (0.6 + b.y * 0.8), 0.6 + b.y * 1.9, b.z * (0.6 + b.y * 0.8));
        sc.setScalar(b.s * fe * Math.sin(b.y * Math.PI) + 0.0001);
        m4.compose(v3, q, sc); bubbles.setMatrixAt(i, m4);
      }
      bubbles.instanceMatrix.needsUpdate = true; bubbles.visible = fe > 0.01;

      const b1 = ease(clamp01(s.barrel)), b2 = ease(clamp01(s.barrel - 1));
      staves.forEach((m, i) => {
        const far = (1 - b1) + b2 * 1.1, d = m.userData.out;
        m.position.set(d.x * far * 2.2, far * (i % 2 ? 0.9 : -0.9), d.z * far * 2.2);
        m.rotation.set(far * m.userData.spin, 0, far * m.userData.spin * 0.6);
        m.visible = s.barrel > 0.02 && s.barrel < 1.98;
      });
      hoops.forEach(h => { const a = clamp01(s.barrel * 1.5 - 0.5) * (1 - b2); h.scale.setScalar(Math.max(a, 0.0001)); h.visible = a > 0.01; });

      renderer.render(scene, cam);
      if (!glOn) { glOn = true; document.documentElement.classList.add('gl-on'); }
    }
    requestAnimationFrame(frame);
  }
  frame();
}

/* ---------- 3D boot ---------- */
const canvas = $('#gl');
let gl = null;
try { gl = canvas.getContext('webgl2', { antialias: true, alpha: true }); } catch (e) { gl = null; }
if (!gl) {
  document.documentElement.classList.add('no-gl');
} else {
  await Promise.all([document.fonts.load('62px "Bodoni Moda"'), document.fonts.load('600 64px Raleway')]).catch(() => {});
  start();
}
