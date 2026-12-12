/* TUTTO SUBITO, POI VEDIAMO — Logica interfaccia (vanilla JS, zero dipendenze) */
(function () {
  'use strict';

  const S = window.SommaMese;
  const Scanner = window.CheckoutScanner;
  if (!S) return;

  const STORAGE_PAUSE = 'tutto_subito_pause_v1';
  const RIDUCI_MOTO = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // -------------------- CASI D'ESEMPIO (verificati con Wolfram nei test) --------------------
  const SCENARI = {
    elena: {
      reddito: 1050, redditoVariabile: false, redditoMagro: 1050, speseFisse: 620,
      piani: [{ nome: 'Libri e materiale', rata: 39, mesiResidui: 2 }],
      acquistoImporto: 165, acquistoNome: 'Borsa università', acquistoRate: 3,
      spesaNecessaria: false, imprevisto: 200
    },
    davide: {
      reddito: 1350, redditoVariabile: true, redditoMagro: 1020, speseFisse: 760,
      piani: [
        { nome: 'Smartphone', rata: 48.5, mesiResidui: 3 },
        { nome: 'Giacca tecnica', rata: 42, mesiResidui: 2 }
      ],
      acquistoImporto: 270, acquistoNome: 'Concerto e treno', acquistoRate: 3,
      spesaNecessaria: false, imprevisto: 150
    },
    luca: {
      reddito: 1050, redditoVariabile: false, redditoMagro: 1050, speseFisse: 780,
      piani: [
        { nome: 'App A · Scarpe', rata: 68, mesiResidui: 3 },
        { nome: 'App B · Elettronica', rata: 59.9, mesiResidui: 2 },
        { nome: 'App C · Abbigliamento', rata: 49.5, mesiResidui: 4 },
        { nome: 'App D · Viaggio', rata: 44, mesiResidui: 1 }
      ],
      acquistoImporto: 299, acquistoNome: 'Smartwatch', acquistoRate: 3,
      spesaNecessaria: false, imprevisto: 200
    },
    chiara: {
      reddito: 1250, redditoVariabile: false, redditoMagro: 1250, speseFisse: 1040,
      piani: [
        { nome: 'Bolletta luce rateizzata', rata: 62, mesiResidui: 4 },
        { nome: 'Lavatrice', rata: 54, mesiResidui: 2 }
      ],
      acquistoImporto: 420, acquistoNome: 'Cure dentistiche figlio', acquistoRate: 4,
      spesaNecessaria: true, imprevisto: 200
    },
  };

  const SHOPS = {
    moda:  { tpl: '#tpl-shop-moda',  url: 'bottega-nord.esempio/checkout',   prezzo: 179.90, nome: 'Giubbotto imbottito' },
    tech:  { tpl: '#tpl-shop-tech',  url: 'techveloce.esempio/cassa',        prezzo: 230.00, nome: 'Cuffie Studio Wireless' },
    norma: { tpl: '#tpl-shop-norma', url: 'bottega-nord.esempio/checkout-ccd2', prezzo: 179.90, nome: 'Giubbotto imbottito (CCD2)' }
  };

  // -------------------- STATO APPLICAZIONE --------------------
  const state = {
    resetConfirm: false,
    activeShop: 'moda',
    scannerOn: false,
    scannerTrovati: []
  };

  const ESEMPI = [
    { nome: 'Luca', etichetta: 'Luca: quattro app aperte', dati: SCENARI.luca },
    { nome: 'Chiara', etichetta: 'Chiara: cure dentistiche', dati: SCENARI.chiara },
    { nome: 'Davide', etichetta: 'Davide: entrate variabili', dati: SCENARI.davide },
    { nome: 'Elena', etichetta: 'Elena: un acquisto che regge', dati: SCENARI.elena }
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3600);
  }

  // -------------------- 1. BARRA PORTFOLIO + CAMBIO COLORE DINAMICO --------------------
  const pfNav = document.getElementById('pf-nav');
  const pfIndic = document.getElementById('pf-indic');
  const pfVoci = Array.from(document.querySelectorAll('.pf-voce'));
  const bands = Array.from(document.querySelectorAll('section[data-sec]'));
  let activeSec = 'inizio';

  function moveNavIndic(secId) {
    const target = pfVoci.find(v => v.dataset.sec === secId) || pfVoci[0];
    if (!target || !pfNav || !pfIndic) return;
    activeSec = secId;
    document.body.setAttribute('data-sezione', secId);
    pfVoci.forEach(v => {
      const on = v === target;
      v.classList.toggle('is-active', on);
      if (on) v.setAttribute('aria-current', 'page');
      else v.removeAttribute('aria-current');
    });
    const navRect = pfNav.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    pfIndic.style.width = `${tRect.width.toFixed(1)}px`;
    pfIndic.style.transform = `translateX(${(tRect.left - navRect.left).toFixed(1)}px)`;
  }

  pfVoci.forEach(v => {
    v.addEventListener('click', () => {
      moveNavIndic(v.dataset.sec);
    });
  });

  if ('IntersectionObserver' in window && bands.length) {
    const io = new IntersectionObserver(entries => {
      let best = null;
      entries.forEach(entry => {
        if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) {
          best = entry;
        }
      });
      if (best && best.target.dataset.sec && best.target.dataset.sec !== activeSec) {
        moveNavIndic(best.target.dataset.sec);
      }
    }, { rootMargin: '-25% 0px -48% 0px', threshold: [0.1, 0.35, 0.6] });
    bands.forEach(b => io.observe(b));
  }

  window.addEventListener('resize', () => moveNavIndic(activeSec));
  requestAnimationFrame(() => moveNavIndic('inizio'));

  // -------------------- 3. IL TUO MESE: grafici collegati all'assistente --------------------
  const nomiMesi = S.monthNames(new Date(2026, 11, 1));
  const nomiMesiLunghi = Array.from({ length: 6 }, (_, i) => new Date(2026, 11 + i, 1).toLocaleDateString('it-IT', { month: 'long' }));

  const meseVuoto = document.getElementById('mese-vuoto');
  const meseStato = document.getElementById('mese-stato');
  const bustaFig = document.getElementById('busta');
  const bustaTitolo = document.getElementById('busta-titolo');
  const bustaSub = document.getElementById('busta-sub');
  const bustaBar = document.getElementById('busta-bar');
  const bustaLeg = document.getElementById('busta-leg');
  const bustaNota = document.getElementById('busta-nota');
  const seiMesiFig = document.getElementById('sei-mesi');
  const chartLeg = document.getElementById('chart-leg');
  const simChart = document.getElementById('sim-chart');
  const monthDetail = document.getElementById('month-detail');
  const chartTableBody = document.getElementById('chart-table-body');
  const pauseSlot = document.getElementById('pause-slot');

  // Serie dei grafici (palette validata per daltonismo) + inchiostri del testo
  const COL = {
    fisse: '#5B6775', attive: '#2F6FBF', nuova: '#EE6B2D', resto: '#E6EDF3',
    griglia: '#E6EBF0', base: '#C2CBD3', ink: '#141C18', ink2: '#56626E', soglia: '#A36108'
  };

  const mese = { res: null, noti: new Set(), esito: false, sel: 0 };
  const tondo = c => S.formatEuro(Math.round(c / 100) * 100, { compact: true });

  function aggiornaMese(dati, noti, esito) {
    mese.noti = noti;
    mese.esito = esito;
    const haAcquisto = noti.has('acquisto') && noti.has('rate');
    const haEntrate = noti.has('entrate');
    if (!haAcquisto && !haEntrate) {
      mese.res = null;
      meseVuoto.hidden = false;
      bustaFig.hidden = true;
      seiMesiFig.hidden = true;
      meseStato.hidden = true;
      return;
    }
    const res = S.valuta({
      ...dati,
      acquistoImporto: haAcquisto ? dati.acquistoImporto : 0,
      reddito: haEntrate ? dati.reddito : 0,
      redditoMagro: haEntrate ? dati.redditoMagro : 0,
      speseFisse: noti.has('fisse') ? dati.speseFisse : 0,
      piani: noti.has('piani') ? dati.piani : [],
      imprevisto: noti.has('imprevisto') ? dati.imprevisto : 0
    });
    mese.res = res;
    mese.sel = res.picco.indice - 1;
    meseVuoto.hidden = true;
    renderStato(res);
    renderBusta(res);
    seiMesiFig.hidden = !haAcquisto && !noti.has('piani');
    if (!seiMesiFig.hidden) {
      renderLegenda(res);
      renderChart(res);
      renderMonthDetail(res);
      renderChartTable(res);
    }
  }

  function renderStato(res) {
    if (!mese.esito) { meseStato.hidden = true; return; }
    const t = {
      verde: ['Regge', '<path d="M5 13l4 4L19 7"/>'],
      giallo: ['Regge a fatica', '<path d="M12 8v5"/><path d="M12 16.5h.01"/>'],
      rosso: ['Non regge', '<path d="M6 6l12 12M18 6L6 18"/>']
    }[res.verdetto];
    meseStato.className = `mese-stato is-${res.verdetto}`;
    meseStato.innerHTML = `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${t[1]}</svg>${t[0]}`;
    meseStato.hidden = false;
  }

  // --- Grafico 1: dove vanno le entrate del mese più pesante (barra segmentata)
  function renderBusta(res) {
    if (!mese.noti.has('entrate')) { bustaFig.hidden = true; return; }
    bustaFig.hidden = false;
    const p = res.picco;
    const entrate = res.redditoBaseC;
    const fisse = mese.noti.has('fisse') ? res.fisseC : 0;
    const usato = fisse + p.totaleC;
    const resto = Math.max(0, entrate - usato);
    const tot = Math.max(entrate, usato, 1);
    const nomeMese = nomiMesiLunghi[p.indice - 1];

    bustaTitolo.textContent = p.totaleC > 0 ? `Dove vanno le entrate di ${nomeMese}, il mese più pesante` : 'Dove vanno le entrate del mese';
    bustaSub.textContent = `${S.formatEuro(entrate)} al mese${res.redditoVariabile ? ', contando il mese più magro' : ''}`;

    const parti = [
      { k: 'fisse', nome: 'Spese fisse', v: fisse, testoScuro: false },
      { k: 'attive', nome: 'Rate già aperte', v: p.attiveC, testoScuro: false },
      { k: 'nuova', nome: 'Nuova rata', v: p.nuovaC, testoScuro: true },
      { k: 'resto', nome: 'Restano liberi', v: resto, testoScuro: true }
    ].filter(x => x.v > 0);

    const larghezza = bustaBar.clientWidth || 520;
    bustaBar.innerHTML = '';
    const senzaEtichetta = new Set();
    parti.forEach(x => {
      const seg = document.createElement('span');
      seg.className = `busta-seg seg-${x.k}`;
      const quota = x.v / tot;
      seg.style.flexGrow = String(quota);
      const testo = tondo(x.v);
      if (quota * larghezza > testo.length * 7.4 + 18) seg.textContent = testo;
      else senzaEtichetta.add(x.k);
      seg.title = `${x.nome}: ${S.formatEuro(x.v)}`;
      bustaBar.appendChild(seg);
    });
    if (usato > entrate) {
      const marca = document.createElement('span');
      const pos = (entrate / tot) * 100;
      marca.className = `busta-marca${pos > 70 ? ' a-sinistra' : ''}`;
      marca.style.left = `${pos}%`;
      marca.innerHTML = '<span>Entrate</span>';
      bustaBar.appendChild(marca);
    }
    bustaBar.setAttribute('aria-label', parti.map(x => `${x.nome} ${S.formatEuro(x.v)}`).join(', '));

    bustaLeg.innerHTML = parti.map(x => `<li><i class="sw sw-${x.k}"></i>${x.nome}${senzaEtichetta.has(x.k) ? ` <b>${tondo(x.v)}</b>` : ''}</li>`).join('');

    if (usato > entrate) {
      bustaNota.hidden = false;
      bustaNota.className = 'busta-nota is-neg';
      bustaNota.innerHTML = `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 8v5"/><path d="M12 16.5h.01"/><circle cx="12" cy="12" r="9"/></svg>A ${nomeMese} mancano <strong>${S.formatEuro(usato - entrate)}</strong> per coprire spese fisse e rate.`;
    } else if (mese.noti.has('fisse') && p.totaleC > 0) {
      bustaNota.hidden = false;
      bustaNota.className = 'busta-nota';
      bustaNota.innerHTML = `Le rate si prendono il <strong>${S.formatPct(p.dtiPct)}</strong> delle entrate: la soglia di attenzione di Banca d'Italia è il 30%.`;
    } else {
      bustaNota.hidden = true;
    }
  }

  // --- Grafico 2: le rate nei prossimi sei mesi
  function mostraLinee(res) {
    return {
      liberi: mese.noti.has('entrate') && mese.noti.has('fisse') && res.liberoC > 0,
      soglia: mese.noti.has('entrate') && res.soglia30C > 0,
      imprevisto: mese.noti.has('imprevisto') && res.imprevistoC > 0 && res.picco.totaleC > 0
    };
  }

  function renderLegenda(res) {
    const L = mostraLinee(res);
    const voci = [];
    if (res.mesi.some(m => m.attiveC > 0)) voci.push('<li><i class="sw sw-attive"></i>Rate già aperte</li>');
    if (res.acquistoC > 0) voci.push('<li><i class="sw sw-nuova"></i>Nuova rata</li>');
    if (L.imprevisto) voci.push('<li><i class="sw sw-imprevisto"></i>Imprevisto</li>');
    if (L.liberi) voci.push('<li><i class="ln ln-liberi"></i>Soldi liberi</li>');
    if (L.soglia) voci.push('<li><i class="ln ln-soglia"></i>30% delle entrate</li>');
    chartLeg.innerHTML = voci.join('');
  }

  function barraArrotondata(x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, h, w / 2));
    return `M${x.toFixed(1)} ${(y + h).toFixed(1)}V${(y + rr).toFixed(1)}Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + rr).toFixed(1)} ${y.toFixed(1)}` +
      `H${(x + w - rr).toFixed(1)}Q${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + rr).toFixed(1)}V${(y + h).toFixed(1)}Z`;
  }

  function renderChart(res) {
    // Il disegno segue la larghezza reale: il testo resta della sua misura anche su telefono
    const W = Math.max(300, Math.min(680, Math.round(simChart.getBoundingClientRect().width) || 560));
    const H = W < 460 ? 230 : 250;
    simChart.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pL = 46, pR = 8, pT = 22, pB = 30;
    const plotW = W - pL - pR;
    const plotH = H - pT - pB;
    const L = mostraLinee(res);
    const piccoIdx = res.picco.indice - 1;

    // Scala con tacche tonde (1, 2, 2,5, 5 × 10^k euro)
    const grezzoE = Math.max(
      L.liberi ? res.liberoC : 0,
      L.soglia ? res.soglia30C : 0,
      res.picco.totaleC + (L.imprevisto ? res.imprevistoC + 200 : 0),
      ...res.mesi.map(m => m.totaleC),
      5000
    ) * 1.1 / 100;
    const passoGrezzo = grezzoE / 4;
    const pot = Math.pow(10, Math.floor(Math.log10(passoGrezzo)));
    const f = passoGrezzo / pot;
    const passoE = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pot;
    const nTacche = Math.ceil(grezzoE / passoE);
    const maxC = nTacche * passoE * 100;
    const yOf = c => pT + plotH - (Math.max(0, c) / maxC) * plotH;
    const colW = plotW / res.mesi.length;
    const barW = Math.min(24, colW * 0.4);
    const GAP = 2;

    let svg = `<defs><pattern id="tratteggio" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#F1F4F7"/><line x1="0" y1="0" x2="0" y2="5" stroke="#8C98A4" stroke-width="1.6"/></pattern></defs>`;

    // Evidenza del mese selezionato (sotto a tutto)
    const xs = pL + colW * mese.sel;
    svg += `<rect x="${(xs + 4).toFixed(1)}" y="${pT - 8}" width="${(colW - 8).toFixed(1)}" height="${plotH + pB + 4}" rx="8" fill="#EEF3F8"/>`;

    for (let k = 0; k <= nTacche; k++) {
      const v = k * passoE;
      const y = yOf(v * 100);
      svg += `<line x1="${pL}" y1="${y.toFixed(1)}" x2="${W - pR}" y2="${y.toFixed(1)}" stroke="${k === 0 ? COL.base : COL.griglia}" stroke-width="1"/>`;
      svg += `<text x="${pL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="ch-tick">${v.toLocaleString('it-IT')} €</text>`;
    }

    res.mesi.forEach((m, i) => {
      const cx = pL + colW * i + colW / 2;
      const x = cx - barW / 2;
      const yBase = yOf(0);
      const isPicco = i === piccoIdx && m.totaleC > 0;
      const strati = [];
      if (m.attiveC > 0) strati.push({ v: m.attiveC, fill: COL.attive });
      if (m.nuovaC > 0) strati.push({ v: m.nuovaC, fill: COL.nuova });
      if (isPicco && L.imprevisto) strati.push({ v: res.imprevistoC, fill: 'url(#tratteggio)' });
      let acc = 0;
      strati.forEach((st, j) => {
        const y0 = yOf(acc);
        const y1 = yOf(acc + st.v);
        const sotto = j > 0 ? GAP : 0;
        const h = Math.max(0, y0 - y1 - sotto);
        if (h > 0.4) {
          const ultimo = j === strati.length - 1;
          svg += ultimo
            ? `<path d="${barraArrotondata(x, y1, barW, h, 4)}" fill="${st.fill}"/>`
            : `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" fill="${st.fill}"/>`;
        }
        acc += st.v;
      });
      if (isPicco) {
        const yTop = yOf(m.totaleC + (L.imprevisto ? res.imprevistoC : 0));
        svg += `<text x="${cx.toFixed(1)}" y="${(yTop - 7).toFixed(1)}" text-anchor="middle" class="ch-val">${tondo(m.totaleC)}</text>`;
      }
      const forte = i === mese.sel || isPicco;
      svg += `<text x="${cx.toFixed(1)}" y="${(yBase + 19).toFixed(1)}" text-anchor="middle" class="ch-mese${forte ? ' is-forte' : ''}">${nomiMesi[i]}</text>`;
    });

    // Linee di riferimento con etichetta a destra, senza sovrapposizioni
    const yLib = L.liberi ? yOf(res.liberoC) : null;
    const y30 = L.soglia ? yOf(res.soglia30C) : null;
    const vicine = yLib !== null && y30 !== null && Math.abs(yLib - y30) < 20;
    const etichetta = (y, sotto, testo) => {
      const w = testo.length * 6.1 + 10;
      const by = sotto ? y + 3 : y - 17;
      svg += `<rect x="${(W - pR - w).toFixed(1)}" y="${by.toFixed(1)}" width="${w.toFixed(1)}" height="14" rx="3" fill="#FFFFFF" opacity="0.92"/>`;
      svg += `<text x="${(W - pR - 5).toFixed(1)}" y="${(by + 10.5).toFixed(1)}" text-anchor="end" class="ch-rif">${testo}</text>`;
    };
    if (yLib !== null) {
      svg += `<line x1="${pL}" y1="${yLib.toFixed(1)}" x2="${W - pR}" y2="${yLib.toFixed(1)}" stroke="${COL.ink}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
      etichetta(yLib, vicine && yLib >= y30, `Soldi liberi ${tondo(res.liberoC)}`);
    }
    if (y30 !== null) {
      svg += `<line x1="${pL}" y1="${y30.toFixed(1)}" x2="${W - pR}" y2="${y30.toFixed(1)}" stroke="${COL.soglia}" stroke-width="1.5" stroke-dasharray="2 3"/>`;
      etichetta(y30, vicine && y30 > yLib, `30% delle entrate ${tondo(res.soglia30C)}`);
    }

    // Aree attive: mouse, tocco e tastiera
    res.mesi.forEach((m, i) => {
      svg += `<rect class="chart-hit" data-mi="${i}" tabindex="0" role="button" aria-label="${nomiMesiLunghi[i]}: rate per ${S.formatEuro(m.totaleC)}" x="${(pL + colW * i + 4).toFixed(1)}" y="${pT - 8}" width="${(colW - 8).toFixed(1)}" height="${plotH + pB + 4}" rx="8" fill="transparent"/>`;
    });

    simChart.innerHTML = svg;
    simChart.querySelectorAll('.chart-hit').forEach(el => {
      const scegli = () => {
        const i = Number(el.dataset.mi);
        if (i === mese.sel) return;
        mese.sel = i;
        renderChart(res);
        renderMonthDetail(res);
      };
      el.addEventListener('click', scegli);
      el.addEventListener('mouseenter', scegli);
      el.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const j = Math.max(0, Math.min(5, mese.sel + (e.key === 'ArrowRight' ? 1 : -1)));
          simChart.querySelector(`.chart-hit[data-mi="${j}"]`)?.dispatchEvent(new Event('click'));
          simChart.querySelector(`.chart-hit[data-mi="${j}"]`)?.focus({ preventScroll: true });
        }
      });
    });
  }

  function renderMonthDetail(res) {
    const m = res.mesi[mese.sel] || res.mesi[0];
    const haEntrate = mese.noti.has('entrate');
    const celle = [];
    if (mese.noti.has('piani')) celle.push([`Rate già aperte a ${nomiMesi[m.indice - 1]}`, S.formatEuro(m.attiveC), '']);
    celle.push(
      [mese.noti.has('piani') ? 'Nuova rata' : `Nuova rata a ${nomiMesi[m.indice - 1]}`, S.formatEuro(m.nuovaC), ''],
      [haEntrate ? `Totale rate, ${S.formatPct(m.dtiPct)} delle entrate` : 'Totale rate', S.formatEuro(m.totaleC), '']
    );
    if (haEntrate && mese.noti.has('fisse')) {
      celle.push(['Restano dopo spese e rate', S.formatEuro(m.margineC, { plus: true }), m.margineC < 0 ? 'is-neg' : 'is-pos']);
    }
    monthDetail.innerHTML = celle.map(c => `<div class="mk-cell"><small>${c[0]}</small><strong class="${c[2]}">${c[1]}</strong></div>`).join('');
  }

  function renderChartTable(res) {
    const conMargine = mese.noti.has('entrate') && mese.noti.has('fisse');
    chartTableBody.innerHTML = res.mesi.map((m, i) => `
      <tr>
        <th scope="row">${nomiMesiLunghi[i]}${m.indice === res.picco.indice && m.totaleC > 0 ? ' (più pesante)' : ''}</th>
        <td>${S.formatEuro(m.attiveC)}</td>
        <td>${S.formatEuro(m.nuovaC)}</td>
        <td><strong>${S.formatEuro(m.totaleC)}</strong></td>
        <td>${mese.noti.has('entrate') ? S.formatPct(m.dtiPct) : 'n.d.'}</td>
        <td class="${conMargine ? (m.margineC < 0 ? 'is-neg' : 'is-pos') : ''}">${conMargine ? S.formatEuro(m.margineC, { plus: true }) : 'n.d.'}</td>
      </tr>`).join('');
  }

  let ridisegno;
  window.addEventListener('resize', () => {
    clearTimeout(ridisegno);
    ridisegno = setTimeout(() => {
      if (!mese.res) return;
      if (!bustaFig.hidden) renderBusta(mese.res);
      if (!seiMesiFig.hidden) renderChart(mese.res);
    }, 120);
  });

  function salvaPausa(nomeAcquisto, importoC, nRate) {
    const list = loadPauses();
    list.unshift({
      id: Date.now(),
      nome: (nomeAcquisto || '').trim() || 'Acquisto valutato',
      importoC,
      rate: nRate,
      data: new Date().toLocaleDateString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    });
    savePauses(list.slice(0, 8));
    renderPauseList();
    showToast('Acquisto messo in pausa per 48 ore (solo su questo dispositivo).');
  }

  function loadPauses() {
    try {
      const raw = localStorage.getItem(STORAGE_PAUSE);
      return raw ? JSON.parse(raw) : [];
    } catch (_) { return []; }
  }
  function savePauses(arr) {
    try { localStorage.setItem(STORAGE_PAUSE, JSON.stringify(arr)); } catch (_) {}
  }

  // Diario delle pause: ogni pausa si chiude con un esito, da cui nascono gli indicatori d'impatto
  const ORE_PAUSA = 48;
  const ESITI = {
    rinuncia: 'Ho rinunciato',
    contanti: 'Pagato senza rate',
    rate: 'Ho usato le rate'
  };

  function renderPauseList() {
    const list = loadPauses();
    if (list.length === 0) {
      pauseSlot.innerHTML = '';
      return;
    }
    const concluse = list.filter(it => ESITI[it.esito]);
    const senzaRate = concluse.filter(it => it.esito !== 'rate').length;
    const quota = concluse.length ? `${Math.round((senzaRate / concluse.length) * 100)}%` : '—';

    pauseSlot.innerHTML = `
      <div class="pause-list" aria-label="Diario delle pause di 48 ore">
        <div class="pause-head">
          <h4>Diario delle pause e indicatori d'impatto</h4>
          <span>solo su questo browser</span>
        </div>
        <div class="pause-kpi">
          <div><b>${list.length}</b><span>acquisti messi in pausa</span></div>
          <div><b>${concluse.length}</b><span>pause con un esito</span></div>
          <div><b>${quota}</b><span>concluse senza nuove rate</span></div>
        </div>
        ${list.map(it => {
          const oreRestanti = Math.max(0, ORE_PAUSA - Math.floor((Date.now() - Number(it.id)) / 3600000));
          const stato = ESITI[it.esito]
            ? `<span class="pause-esito pause-esito-${it.esito}">${ESITI[it.esito]}</span>`
            : `<span class="pause-timer">${oreRestanti > 0 ? `Pausa attiva: ancora ${oreRestanti} h` : 'Pausa finita'} · com'è andata?</span>
               <span class="pause-scelte">
                 ${Object.keys(ESITI).map(k => `<button type="button" class="pause-btn" data-esito="${k}" data-id="${it.id}">${ESITI[k]}</button>`).join('')}
               </span>`;
          return `
          <div class="pause-item">
            <div class="pause-info">
              <span><strong>${escapeHtml(it.nome)}</strong> · ${S.formatEuro(it.importoC)} (${it.rate} rate) · <span class="pause-data">${escapeHtml(it.data)}</span></span>
              <div class="pause-stato">${stato}</div>
            </div>
            <button type="button" class="pause-del" data-del-pause="${it.id}" aria-label="Rimuovi ${escapeHtml(it.nome)} dal diario">Rimuovi</button>
          </div>`;
        }).join('')}
      </div>
    `;
    pauseSlot.querySelectorAll('[data-esito]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        savePauses(loadPauses().map(x => (x.id === id ? { ...x, esito: btn.dataset.esito } : x)));
        renderPauseList();
        showToast('Esito salvato: aggiorna gli indicatori d\'impatto (solo su questo dispositivo).');
      });
    });
    pauseSlot.querySelectorAll('[data-del-pause]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.delPause);
        savePauses(loadPauses().filter(x => x.id !== id));
        renderPauseList();
      });
    });
  }

  // -------------------- 4. SCANNER CHECKOUT (MATITA ROSSA & BLU) --------------------
  const negozioEl = document.getElementById('negozio');
  const annotEl = document.getElementById('annotazioni');
  const bfPage = document.getElementById('bf-page');
  const bfUrl = document.getElementById('bf-url');
  const scannerPanel = document.getElementById('scanner-panel');
  const btnScanMain = document.getElementById('btn-scan-main');
  const lblScanMain = document.getElementById('lbl-scan-main');
  const btnScanExt = document.getElementById('btn-scan-ext');
  const shopTabs = Array.from(document.querySelectorAll('.shop-tab'));
  let timerId = null;

  function prng(seme) {
    let s = (seme * 7919) % 233280;
    return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }

  function curva(pts) {
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let j = 0; j < pts.length - 1; j++) {
      const p0 = pts[j - 1] || pts[j];
      const p1 = pts[j];
      const p2 = pts[j + 1];
      const p3 = pts[j + 2] || p2;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)}` +
           ` ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)}` +
           ` ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }

  function ellisseAMano(cx, cy, rx, ry, seme) {
    const rnd = prng(seme), pts = [], N = 26;
    const a0 = -2.4 + rnd() * 0.5, giro = Math.PI * 2 + 0.5, rot = (rnd() - 0.5) * 0.08;
    for (let i = 0; i <= N; i++) {
      const t = a0 + (giro * i) / N;
      const k = 1 + (rnd() - 0.5) * 0.05 + (i / N) * 0.06;
      const x = rx * k * Math.cos(t), y = ry * k * Math.sin(t);
      pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
    }
    return curva(pts);
  }

  function riquadroAMano(x, y, w, h, seme) {
    const rnd = prng(seme), j = () => (rnd() - 0.5) * 4;
    const a = [x + j(), y + j()], b = [x + w + j(), y + j()], c = [x + w + j(), y + h + j()], d = [x + j(), y + h + j()];
    const pts = [
      [a[0] - 6, a[1] + 2], a, [(a[0] + b[0]) / 2, a[1] - 1.5], b,
      [b[0] + 1, (b[1] + c[1]) / 2], c, [(c[0] + d[0]) / 2, c[1] + 1.5], d,
      [d[0] - 1, (d[1] + a[1]) / 2], [a[0] + 2, a[1] - 1], [a[0] + 24, a[1] - 3]
    ];
    return curva(pts);
  }

  function rettangoloTesto(el) {
    try {
      const rg = document.createRange();
      rg.selectNodeContents(el);
      const r = rg.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return r;
    } catch (_) {}
    return el.getBoundingClientRect();
  }

  function drawAnnotations(anima) {
    if (!annotEl || !bfPage) return;
    annotEl.innerHTML = '';
    if (!state.scannerOn) return;
    const box = bfPage.getBoundingClientRect();
    if (!box.width || !box.height) return;
    annotEl.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const ns = 'http://www.w3.org/2000/svg';

    state.scannerTrovati.forEach((t, i) => {
      if (!t.el || t.matita === 'nota' || !t.el.isConnected) return;
      const mancante = t.id === 'avviso';
      const r = mancante ? t.el.getBoundingClientRect() : rettangoloTesto(t.el);
      const x = r.left - box.left, y = r.top - box.top, w = r.width, h = r.height;
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('data-i', String(i));
      annotEl.appendChild(g);

      const path = document.createElementNS(ns, 'path');
      let bx, by;
      if (mancante) {
        const ax = x + 28, ay = y + h + 4;
        path.setAttribute('d', `M${ax - 9} ${ay + 14} Q${ax - 3} ${ay + 5} ${ax} ${ay} Q${ax + 3} ${ay + 6} ${ax + 10} ${ay + 15}`);
        const nota = document.createElementNS(ns, 'text');
        nota.setAttribute('x', String(ax + 18));
        nota.setAttribute('y', String(ay + 15));
        nota.setAttribute('class', 'nota-mano');
        nota.textContent = 'manca: «Prendere in prestito denaro costa denaro»';
        g.appendChild(nota);
        if (nota.getComputedTextLength && ax + 18 + nota.getComputedTextLength() > box.width - 8) {
          nota.textContent = '';
          [['manca: «Prendere in prestito', 0], ['denaro costa denaro»', 16]].forEach(riga => {
            const ts = document.createElementNS(ns, 'tspan');
            ts.setAttribute('x', String(ax + 18));
            ts.setAttribute('dy', String(riga[1]));
            ts.textContent = riga[0];
            nota.appendChild(ts);
          });
        }
        bx = ax - 20; by = ay + 10;
      } else {
        const largo = w > 250 || w > box.width * 0.58;
        if (largo) {
          path.setAttribute('d', riquadroAMano(x - 6, y - 5, w + 12, h + 10, i + 3));
          bx = Math.min(box.width - 14, x + w + 8);
          by = Math.max(12, y - 6);
        } else {
          const rx = w / 2 + 16, ry = h / 2 + 9;
          path.setAttribute('d', ellisseAMano(x + w / 2, y + h / 2, rx, ry, i + 3));
          bx = Math.min(box.width - 14, x + w / 2 + rx * 0.9);
          by = Math.max(12, y + h / 2 - ry * 0.84);
        }
      }

      path.setAttribute('class', `tratto-${t.matita}${anima && !RIDUCI_MOTO ? ' disegna' : ''}`);
      g.insertBefore(path, g.firstChild);

      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', String(bx));
      c.setAttribute('cy', String(by));
      c.setAttribute('r', '11');
      c.setAttribute('class', `bollino-${t.matita}`);

      const tx = document.createElementNS(ns, 'text');
      tx.setAttribute('x', String(bx));
      tx.setAttribute('y', String(by));
      tx.textContent = String(i + 1);

      g.appendChild(c);
      g.appendChild(tx);

      if (anima && !RIDUCI_MOTO) {
        const len = path.getTotalLength();
        path.style.setProperty('--l', String(len));
        path.style.animationDelay = `${(i * 0.16).toFixed(2)}s`;
      }
    });
  }

  function mountShop(shopId) {
    clearInterval(timerId);
    state.activeShop = shopId;
    const cfg = SHOPS[shopId] || SHOPS.moda;
    if (bfUrl) bfUrl.textContent = cfg.url;
    shopTabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.shop === shopId)));

    const tpl = document.querySelector(cfg.tpl);
    if (!tpl || !negozioEl) return;
    negozioEl.innerHTML = '';
    negozioEl.appendChild(tpl.content.cloneNode(true));

    const timer = negozioEl.querySelector('.bn-timer');
    if (timer) {
      let sec = 299;
      timerId = setInterval(() => {
        sec = sec <= 0 ? 299 : sec - 1;
        timer.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
      }, 1000);
    }

    const pagaBtn = negozioEl.querySelector('[data-paga]');
    negozioEl.querySelectorAll('input[name="bn-modo"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (!pagaBtn) return;
        pagaBtn.disabled = false;
        pagaBtn.textContent = radio.value === 'rate'
          ? 'Conferma: 3 rate da 59,97 €'
          : 'Conferma: paga 179,90 € subito';
      });
    });

    pagaBtn?.addEventListener('click', () => {
      const sceltaRate = negozioEl.querySelector('[data-scelta-rate]');
      if (!sceltaRate || !sceltaRate.checked) {
        showToast('Hai scelto il pagamento intero: nessuna rata da scansionare.');
        return;
      }
      setScannerState(true);
      showToast('Scanner acceso automaticamente prima della conferma a rate.');
    });

    if (state.scannerOn && Scanner) {
      state.scannerTrovati = Scanner.leggi(negozioEl);
      drawAnnotations(true);
    } else {
      state.scannerTrovati = [];
      drawAnnotations(false);
    }
    renderScannerPanel();
  }

  function setScannerState(on) {
    state.scannerOn = on;
    bfPage?.classList.toggle('scan-on', on);
    btnScanMain?.setAttribute('aria-pressed', String(on));
    btnScanExt?.setAttribute('aria-pressed', String(on));
    btnScanExt?.classList.remove('chiama');
    if (lblScanMain) lblScanMain.textContent = on ? 'Spegni Scanner' : 'Avvia Scanner sul checkout';
    if (on && Scanner) {
      state.scannerTrovati = Scanner.leggi(negozioEl);
    } else {
      state.scannerTrovati = [];
    }
    drawAnnotations(on);
    renderScannerPanel();
  }

  function renderScannerPanel() {
    if (!scannerPanel) return;
    if (!state.scannerOn) {
      scannerPanel.innerHTML = `
        <div class="sp-empty">
          <div class="sp-empty-ico" aria-hidden="true">
            <svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8.5 11h5"/></svg>
          </div>
          <h3>Lo Scanner è pronto</h3>
          <p>Premi <strong>«Avvia Scanner sul checkout»</strong> (oppure prova a cliccare il pulsante di pagamento del negozio) per cerchiare dal vivo gli errori con la matita rossa e blu.</p>
          <button type="button" class="btn btn-scanner" id="btn-scan-empty">Avvia Scanner adesso</button>
        </div>
      `;
      document.getElementById('btn-scan-empty')?.addEventListener('click', () => setScannerState(true));
      return;
    }

    const rosse = state.scannerTrovati.filter(t => t.matita === 'rossa').length;
    const blu = state.scannerTrovati.filter(t => t.matita === 'blu').length;
    const cfg = SHOPS[state.activeShop] || SHOPS.moda;
    const isClean = rosse + blu === 0;

    const sintesi = isClean
      ? 'Questo checkout rispetta i requisiti della Direttiva CCD2. Resta però il limite Σ qui sotto, che nessun negozio può risolvere da solo.'
      : `Lo Scanner ha trovato ${rosse} ${rosse === 1 ? 'violazione' : 'violazioni'} della CCD2 (matita rossa) e ${blu} ${blu === 1 ? 'trucco psicologico' : 'trucchi psicologici'} (matita blu). Clicca una voce per evidenziarla sul checkout; la voce Σ è il limite che resta anche nei negozi a norma.`;

    scannerPanel.innerHTML = `
      <div class="sp-head">
        <h3>Esito Scanner</h3>
        <span class="${isClean ? 'sp-badge-ok' : 'sp-badge-warn'}">${isClean ? '0 errori · A norma' : `${rosse + blu} segnalazioni`}</span>
      </div>
      <p class="sp-summary">${escapeHtml(sintesi)}</p>
      <ul class="sp-list">
        ${state.scannerTrovati.map((t, idx) => `
          <li>
            <button type="button" class="sp-item" data-i="${idx}" aria-expanded="${idx === 0 ? 'true' : 'false'}">
              <span class="sp-num sp-num-${t.matita}">${t.matita === 'nota' ? 'Σ' : idx + 1}</span>
              <span>
                <b>${escapeHtml(t.titolo)}</b>
                <span class="sp-det">
                  ${escapeHtml(t.testo)}
                  <small>${escapeHtml(t.fonte)}</small>
                </span>
              </span>
            </button>
          </li>
        `).join('')}
      </ul>
      <div class="sp-legend">
        <span><i style="background:#C02B25"></i>Matita rossa: vietato dalla CCD2</span>
        <span><i style="background:#2552C7"></i>Matita blu: trucco psicologico</span>
      </div>
      <div class="sp-footer-cta">
        <button type="button" class="btn btn-subtle" id="btn-carry-to-sim">Controlla ${cfg.prezzo.toFixed(2).replace('.', ',')} € con l'assistente</button>
      </div>
    `;

    // Evidenzia il primo elemento se disponibile
    const firstG = annotEl?.querySelector('g[data-i="0"]');
    if (firstG) firstG.classList.add('evidenzia');

    scannerPanel.querySelectorAll('.sp-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const wasOpen = btn.getAttribute('aria-expanded') === 'true';
        scannerPanel.querySelectorAll('.sp-item').forEach(b => b.setAttribute('aria-expanded', 'false'));
        annotEl?.querySelectorAll('g').forEach(g => g.classList.remove('evidenzia'));
        if (!wasOpen) {
          btn.setAttribute('aria-expanded', 'true');
          const g = annotEl?.querySelector(`g[data-i="${btn.dataset.i}"]`);
          if (g) g.classList.add('evidenzia');
        }
      });
    });

    document.getElementById('btn-carry-to-sim')?.addEventListener('click', () => {
      assistente?.avviaConAcquisto({ nome: cfg.nome, importo: cfg.prezzo, rate: 3 });
      document.getElementById('assistente')?.scrollIntoView({ behavior: RIDUCI_MOTO ? 'auto' : 'smooth' });
    });
  }

  btnScanMain?.addEventListener('click', () => setScannerState(!state.scannerOn));
  btnScanExt?.addEventListener('click', () => setScannerState(!state.scannerOn));
  shopTabs.forEach(tab => {
    tab.addEventListener('click', () => mountShop(tab.dataset.shop));
  });

  if ('ResizeObserver' in window && bfPage) {
    let rafId;
    new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => drawAnnotations(false));
    }).observe(bfPage);
  }

  // -------------------- 5. AZZERAMENTO DATI LOCALI --------------------
  const btnResetDati = document.getElementById('btn-reset-dati');
  btnResetDati?.addEventListener('click', () => {
    if (!state.resetConfirm) {
      state.resetConfirm = true;
      btnResetDati.textContent = 'Conferma: cancella tutto dal browser';
      setTimeout(() => {
        if (state.resetConfirm) {
          state.resetConfirm = false;
          btnResetDati.textContent = 'Azzera dati locali';
        }
      }, 6000);
      return;
    }
    try { localStorage.removeItem(STORAGE_PAUSE); } catch (_) {}
    state.resetConfirm = false;
    btnResetDati.textContent = 'Dati locali azzerati';
    renderPauseList();
    showToast('Tutti i dati salvati in locale sono stati azzerati.');
    setTimeout(() => { btnResetDati.textContent = 'Azzera dati locali'; }, 2500);
  });

  // -------------------- 6. ASSISTENTE DEL MESE (stesso motore dei test) --------------------
  const assistente = window.Assistente ? window.Assistente.monta(document.getElementById('as-chat'), {
    S,
    mesi: nomiMesiLunghi,
    esempi: ESEMPI,
    onAggiorna: aggiornaMese,
    onApplica() {
      document.getElementById('mese')?.scrollIntoView({ behavior: RIDUCI_MOTO ? 'auto' : 'smooth', block: 'start' });
    },
    onPausa(dati, res) {
      salvaPausa(dati.acquistoNome, res.acquistoC, res.nRate);
    }
  }) : null;

  // Il link «Come decido l'esito?» apre e mostra il riquadro con le regole
  document.addEventListener('click', ev => {
    const link = ev.target.closest('a[href="#metodo"]');
    const metodo = document.getElementById('metodo');
    if (!link || !metodo) return;
    ev.preventDefault();
    metodo.open = true;
    metodo.scrollIntoView({ behavior: RIDUCI_MOTO ? 'auto' : 'smooth', block: 'center' });
    metodo.querySelector('summary')?.focus({ preventScroll: true });
  });

  // Avvio iniziale
  renderPauseList();
  mountShop('moda');
})();
