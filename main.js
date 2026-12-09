import * as THREE from 'three';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
import { RANGE, makeBottle, paintBottle } from './bottle.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- content ---------- */
const WINES = {
  papaluas: { name: 'Papaluas Branco Reserva', grapes: 'Branco Reserva 2024 · DOC Alentejo · 12,5%', notes: 'Medalha de prata no Concours Mondial de Bruxelles 2026. Um branco de caráter e elegância, para a mesa e para a noite.', bars: [.6, .15, .75, .7], price: 'R$ 189', temp: 'servir a 10 °C', img: 'img/c/papaluas.webp' },
  sacrificio: { name: 'Sacrifício', grapes: 'Tinto · DOC Alentejo', notes: 'O tinto que recebe as visitas no wine shop de Évora. Fruta madura e taninos que pedem carne.', bars: [.8, .7, .5, .75], price: 'R$ 159', temp: 'servir a 16 °C', img: 'img/c/sacrificio.webp' },
  ostium: { name: 'Ostium Colheita Selecionada', grapes: 'Tinto Colheita Selecionada 2024 · DOC Alentejo', notes: 'Ostium quer dizer porta. No rótulo, um portal antigo de Évora; no copo, um tinto aberto e generoso.', bars: [.7, .55, .55, .85], price: 'R$ 129', temp: 'servir a 16 °C', img: 'img/c/ostium.webp' },
};
const DISHES = [
  ['papaluas', 'A frescura do branco corta a gordura do pirão e aguenta o tempero do caranguejo.'],
  ['papaluas', 'Peixe, leite de coco e coentro pedem um branco com corpo e acidez. É o Papaluas.'],
  ['sacrificio', 'O sal da carne de sol amacia os taninos do tinto, e a manteiga de garrafa fecha o par.'],
  ['ostium', 'Feijão, queijo coalho e nata pedem um tinto generoso, mas sem peso. O Ostium tem a medida certa.'],
  ['papaluas', 'Queijo coalho tostado e um branco gelado. Salgado com fresco, como uma tarde na Beira-Mar.'],
  ['sacrificio', 'Gordura na brasa e um tinto do Alentejo com estrutura: o par mais simples do churrasco.'],
];

/* ---------- UI ---------- */
const nav = $('.nav');
const cellar = $('#vinhos');
const navObs = () => {
  const y = 40;
  const onLight = $$('.light, .cellar:not([data-wine=papaluas])').some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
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
    $('.w-price', panel).innerHTML = `<span data-assumed>${w.price}</span><small>${w.temp}</small>`;
    $('[data-order]', panel).dataset.order = key;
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
      $('[data-order]', card).dataset.order = key;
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
// Os dados de exemplo (castas, análises, preços, selos sem fonte) esperam a ficha real do cliente.
const CATALOG = [
  { k: 'papaluas', name: 'Papaluas Branco Reserva', type: 'branco', year: '2024', tone: '#0f6a4d', toneD: '#0b3d2f',
    seal: { metal: 'silver', top: 'Prata', main: 'Bruxelas', sub: '2026' },
    notes: 'Um branco de caráter e elegância, reconhecido entre os melhores do mundo.', bars: [.6, .15, .75, .7], price: 'R$ 189',
    spec: { Castas: 'Antão Vaz, Arinto, Verdelho', Região: 'DOC Alentejo, Évora', Vinificação: 'Fermentação em inox a 14 °C', Estágio: '6 meses sobre borras finas', Álcool: '12,5% vol', 'Acidez total': '6,1 g/L', 'Açúcares': '1,2 g/L', Servir: '10 °C', Guarda: 'Até 2029', Harmonização: 'Peixe grelhado, caranguejo, queijos frescos' } },
  { k: 'papaluasTinto', name: 'Papaluas Tinto Reserva', type: 'tinto', year: '2022', tone: '#2c3f7a', toneD: '#141d3a',
    seal: { metal: 'gold', top: 'Melhor tinto', main: 'Alentejo', sub: '2025' },
    notes: 'A lua cheia em versão tinta: fruta escura, especiaria e um final longo.', bars: [.85, .75, .5, .8], price: 'R$ 219',
    spec: { Castas: 'Alicante Bouschet, Syrah, Aragonez', Região: 'DOC Alentejo, Évora', Vinificação: 'Maceração pelicular de 15 dias', Estágio: '12 meses em barrica de carvalho francês', Álcool: '14% vol', 'Acidez total': '5,4 g/L', 'Açúcares': '1,8 g/L', Servir: '16 a 18 °C', Guarda: 'Até 2034', Harmonização: 'Carne de sol, cabrito, queijos curados' } },
  { k: 'sacrificio', name: 'Sacrifício Tinto', type: 'tinto', year: '2019', tone: '#8a9a5a', toneD: '#3c4a2a',
    seal: { metal: 'gold', top: 'Ouro', main: 'Concurso', sub: '20XX' },
    notes: 'O tinto que recebe as visitas no wine shop de Évora. Fruta madura e taninos firmes.', bars: [.8, .7, .5, .75], price: 'R$ 159',
    spec: { Castas: 'Trincadeira, Aragonez, Alicante Bouschet', Região: 'DOC Alentejo, Évora', Vinificação: 'Lagar com pisa a pé', Estágio: '18 meses em barrica, 12 em garrafa', Álcool: '14,5% vol', 'Acidez total': '5,2 g/L', 'Açúcares': '2,0 g/L', Servir: '17 °C', Guarda: 'Até 2032', Harmonização: 'Picanha, javali, baião de dois' } },
  { k: 'sacrificioBranco', name: 'Sacrifício Branco', type: 'branco', year: '2023', tone: '#c9b46a', toneD: '#4a4126',
    seal: null,
    notes: 'Branco de guarda, com estágio em madeira: fruta madura, avelã e frescura.', bars: [.7, .2, .65, .6], price: 'R$ 149',
    spec: { Castas: 'Antão Vaz, Roupeiro', Região: 'DOC Alentejo, Évora', Vinificação: 'Fermentação parcial em barrica', Estágio: '8 meses em barrica usada', Álcool: '13% vol', 'Acidez total': '5,8 g/L', 'Açúcares': '1,5 g/L', Servir: '12 °C', Guarda: 'Até 2030', Harmonização: 'Peixada, bacalhau, aves' } },
  { k: 'ostium', name: 'Ostium Colheita Selecionada', type: 'tinto', year: '2024', tone: '#3a52b0', toneD: '#141a33',
    seal: null,
    notes: 'Ostium quer dizer porta. No rótulo, um portal antigo de Évora; no copo, um tinto aberto e generoso.', bars: [.7, .55, .55, .85], price: 'R$ 129',
    spec: { Castas: 'Aragonez, Trincadeira, Touriga Nacional', Região: 'DOC Alentejo, Évora', Vinificação: 'Fermentação em inox com remontagens', Estágio: '4 meses em inox', Álcool: '13,5% vol', 'Acidez total': '5,5 g/L', 'Açúcares': '2,2 g/L', Servir: '16 °C', Guarda: 'Até 2028', Harmonização: 'Massas, pizzas, petiscos de boteco' } },
  { k: 'ostiumRose', name: 'Ostium Rosé', type: 'rose', year: '2025', tone: '#d98a86', toneD: '#5a2430',
    seal: null,
    notes: 'Rosé seco e leve, de prensagem direta. Morango, romã e uma ponta salina.', bars: [.35, .1, .8, .9], price: 'R$ 119',
    spec: { Castas: 'Aragonez, Touriga Nacional', Região: 'Vinho Regional Alentejano', Vinificação: 'Prensagem direta, fermentação a 13 °C', Estágio: '3 meses em inox', Álcool: '12% vol', 'Acidez total': '6,0 g/L', 'Açúcares': '1,6 g/L', Servir: '8 °C', Guarda: 'Até 2027', Harmonização: 'Tapioca, camarão, praia' } },
];
const TYPE = { tinto: 'Tinto', branco: 'Branco', rose: 'Rosé' };
let sealN = 0;
function sealHTML(s, extra = '') {
  if (!s) return `<div class="${extra} seal empty" title="Espaço para selo de conquista"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 5" class="ring"/></svg><b>Espaço para selo</b></div>`;
  const g = s.metal === 'gold' ? ['#f3dc94', '#c9a45c', '#8a6a2a'] : ['#f1f3f5', '#b9c0c7', '#6e767e'];
  const id = 'sg' + (sealN++);
  const dots = Array.from({ length: 24 }, (_, i) => `<circle cx="${(50 + 46 * Math.cos(i / 24 * 6.283)).toFixed(1)}" cy="${(50 + 46 * Math.sin(i / 24 * 6.283)).toFixed(1)}" r="4.2" fill="${g[1]}"/>`).join('');
  return `<div class="${extra} seal ${s.metal} shine" role="img" aria-label="Selo: ${s.top} ${s.main} ${s.sub}"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="${id}" cx="35%" cy="30%"><stop offset="0" stop-color="${g[0]}"/><stop offset=".6" stop-color="${g[1]}"/><stop offset="1" stop-color="${g[2]}"/></radialGradient></defs><g class="ring">${dots}</g><circle cx="50" cy="50" r="44" fill="url(#${id})"/><circle cx="50" cy="50" r="38" fill="none" stroke="${g[2]}" stroke-width=".8" opacity=".6"/></svg><b>${s.top}<em>${s.main}</em>${s.sub}</b></div>`;
}
{
  const grid = $('#cat-grid');
  grid.innerHTML = CATALOG.map((w, i) => `<li class="wcard" data-type="${w.type}" style="--i:${i};--tone:${w.tone}">
    <button type="button" data-k="${i}" aria-haspopup="dialog">
      <div class="wc-stage">${sealHTML(w.seal)}<img src="img/cat/${w.k}.webp" alt="Garrafa de ${w.name} ${w.year}" width="254" height="745" loading="lazy"></div>
      <div class="wc-body"><h3>${w.name}</h3><span class="wc-price" data-assumed>${w.price}</span><p class="wc-meta">${TYPE[w.type]} · ${w.year} · DOC Alentejo</p><span class="wc-more">Ver ficha técnica <i>→</i></span></div>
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
    const img = $('.sh-bottle', sheet); img.src = `img/cat/${w.k}.webp`; img.alt = `Garrafa de ${w.name} ${w.year}`;
    $('.sh-seal', sheet).outerHTML = sealHTML(w.seal, 'sh-seal');
    $('.sh-kicker', sheet).textContent = `${TYPE[w.type]} · ${w.year}`;
    $('#sh-name').textContent = w.name;
    $('.sh-notes', sheet).textContent = w.notes;
    $$('.sh-bars span', sheet).forEach((s, k) => s.style.setProperty('--v', w.bars[k]));
    $('.spec', sheet).innerHTML = Object.entries(w.spec).map(([dt, dd], k) => `<div style="--i:${k}"${dt === 'Harmonização' ? ' class="wide"' : ''}><dt>${dt}</dt><dd>${dd}</dd></div>`).join('');
    $('.sh-price', sheet).textContent = w.price;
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
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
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
  const talha = new THREE.Mesh(new THREE.LatheGeometry(talhaShape, 64, Math.PI * 0.5, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xb0603a, roughness: 0.82, sheen: 0.5, sheenColor: new THREE.Color(0xe8a070), side: THREE.DoubleSide, transparent: true }));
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
      toLocal(label, -L1 * 1.45 - L2 * 2.2, 1.12 + L1 * 0.15 + L2 * 0.6, L1 * 0.7);
      label.rotation.y = -ry * L1 + L1 * 0.35;
      label.scale.setScalar(1 + L1 * 0.3);
      label.material.opacity = 1 - L2; label.visible = L2 < 0.98;

      const gq = ease(clamp01(s.glass));
      glass.position.set(0, gq * 3.2, 0); glass.scale.setScalar(1 + gq * 0.15);
      glass.material.opacity = 1 - gq; glass.visible = gq < 0.9;

      const lq = clamp01(s.liquid) * (1 - fx.dip * 0.92);
      liquid.scale.set(1, Math.max(lq, 0.001), 1); liquid.visible = lq > 0.02;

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
  await document.fonts.load('80px Gloock').catch(() => {});
  start();
}
