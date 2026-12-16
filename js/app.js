/* TUTTO SUBITO, POI VEDIAMO — Logica interfaccia (vanilla JS, zero dipendenze) */
(function () {
  'use strict';

  const S = window.SommaMese;
  const Scanner = window.CheckoutScanner;
  if (!S) return;

  // -------------------- LINGUA (italiano / inglese) --------------------
  // Lingua.get() dice la lingua scelta; tx('chiave', valori…) restituisce il testo giusto.
  const Lingua = window.Lingua || { get: () => 'it', applica() {}, imposta() {}, suCambio() {}, locale: () => 'it-IT' };
  const TX = {
    it: {
      regge: 'Regge', reggeFatica: 'Regge a fatica', nonRegge: 'Non regge',
      bustaPicco: m => `Dove vanno le entrate di ${m}, il mese più pesante`,
      bustaMese: 'Dove vanno le entrate del mese',
      bustaSub: (v, varia) => `${v} al mese${varia ? ', contando il mese più magro' : ''}`,
      fisse: 'Spese fisse', attive: 'Rate già aperte', nuova: 'Nuova rata', liberi: 'Restano liberi',
      entrate: 'Entrate',
      mancano: (m, v) => `A ${m} mancano <strong>${v}</strong> per coprire spese fisse e rate.`,
      quota: pct => `Le rate si prendono il <strong>${pct}</strong> delle entrate: la soglia di attenzione di Banca d'Italia è il 30%.`,
      imprevisto: 'Imprevisto', soldiLiberi: 'Soldi liberi', trenta: '30% delle entrate',
      tick: v => `${v.toLocaleString('it-IT')} €`,
      hitAria: (m, v) => `${m}: rate per ${v}`,
      attiveA: m => `Rate già aperte a ${m}`, nuovaA: m => `Nuova rata a ${m}`,
      totaleRate: 'Totale rate', totalePct: pct => `Totale rate, ${pct} delle entrate`,
      restano: 'Restano dopo spese e rate',
      piuPesante: ' (più pesante)', nd: 'n.d.',
      acquistoValutato: 'Acquisto valutato',
      pausaToast: 'Acquisto messo in pausa per 48 ore (solo su questo dispositivo).',
      esiti: { rinuncia: 'Ho rinunciato', contanti: 'Pagato senza rate', rate: 'Ho usato le rate' },
      diarioAria: 'Diario delle pause di 48 ore',
      diarioTitolo: 'Diario delle pause e indicatori d\'impatto',
      soloBrowser: 'solo su questo browser',
      kpi1: 'acquisti messi in pausa', kpi2: 'pause con un esito', kpi3: 'concluse senza nuove rate',
      pausaAttiva: h => `Pausa attiva: ancora ${h} h`, pausaFinita: 'Pausa finita', comeAndata: 'com\'è andata?',
      nRate: n => `${n} rate`,
      rimuoviAria: nome => `Rimuovi ${nome} dal diario`, rimuovi: 'Rimuovi',
      esitoToast: 'Esito salvato: aggiorna gli indicatori d\'impatto (solo su questo dispositivo).',
      mancaAvviso: 'manca: «Prendere in prestito denaro costa denaro»',
      mancaAvvisoRighe: ['manca: «Prendere in prestito', 'denaro costa denaro»'],
      confermaRate: 'Conferma: 3 rate da 59,97 €', confermaSubito: 'Conferma: paga 179,90 € subito',
      pagamentoIntero: 'Hai scelto il pagamento intero: nessuna rata da scansionare.',
      scannerAuto: 'Scanner acceso automaticamente prima della conferma a rate.',
      spegni: 'Spegni Scanner', avvia: 'Avvia Scanner sul checkout',
      sondTitolo: 'Due domande veloci',
      sondSub: 'Anonime: le risposte restano su questo dispositivo e formano lo schema qui sotto.',
      sondQ1: 'Hai capito che cosa vieta la Direttiva CCD2 in un checkout?',
      sondQ2: 'Ti senti più consapevole prima di pagare a rate?',
      sondSi: 'Sì', sondNo: 'No',
      sondGrazie: 'Grazie: risposta aggiunta allo schema.',
      sondSchema: 'Risposte raccolte su questo dispositivo',
      sondConta: n => `${n} ${n === 1 ? 'risposta' : 'risposte'}`,
      sondQ1breve: 'Ha capito cosa vieta la CCD2', sondQ2breve: 'Si sente più consapevole',
      sondAncora: 'Rispondi di nuovo',
      prontoTitolo: 'Lo Scanner è pronto',
      prontoTesto: 'Premi <strong>«Avvia Scanner sul checkout»</strong> (oppure prova a cliccare il pulsante di pagamento del negozio) per cerchiare dal vivo gli errori con la matita rossa e blu.',
      avviaOra: 'Avvia Scanner adesso',
      pulito: 'Questo checkout rispetta i requisiti della Direttiva CCD2. Resta però il limite Σ qui sotto, che nessun negozio può risolvere da solo.',
      trovati: (r, b) => `Lo Scanner ha trovato ${r} ${r === 1 ? 'violazione' : 'violazioni'} della CCD2 (matita rossa) e ${b} ${b === 1 ? 'trucco psicologico' : 'trucchi psicologici'} (matita blu). Clicca una voce per evidenziarla sul checkout; la voce Σ è il limite che resta anche nei negozi a norma.`,
      esitoScanner: 'Esito Scanner', aNorma: '0 errori · A norma', segnalazioni: n => `${n} segnalazioni`,
      legRossa: 'Matita rossa: vietato dalla CCD2', legBlu: 'Matita blu: trucco psicologico',
      controlla: v => `Controlla ${v} con l'assistente`,
      resetConferma: 'Conferma: cancella tutto dal browser', resetFatto: 'Dati locali azzerati', reset: 'Azzera dati locali',
      resetToast: 'Tutti i dati salvati in locale sono stati azzerati.',
      esempi: [['Luca', 'Luca: quattro app aperte'], ['Chiara', 'Chiara: cure dentistiche'], ['Davide', 'Davide: entrate variabili'], ['Elena', 'Elena: un acquisto che regge']],
      negozi: { moda: 'Giubbotto imbottito', tech: 'Cuffie Studio Wireless', norma: 'Giubbotto imbottito (CCD2)' }
    },
    en: {
      regge: 'Holds up', reggeFatica: 'Only just', nonRegge: 'Doesn’t hold up',
      bustaPicco: m => `Where your income goes in ${m}, the heaviest month`,
      bustaMese: 'Where your monthly income goes',
      bustaSub: (v, varia) => `${v} a month${varia ? ', counting the leanest month' : ''}`,
      fisse: 'Fixed costs', attive: 'Existing installments', nuova: 'New installment', liberi: 'Left over',
      entrate: 'Income',
      mancano: (m, v) => `In ${m} you are <strong>${v}</strong> short of covering fixed costs and installments.`,
      quota: pct => `Installments take <strong>${pct}</strong> of your income: the Bank of Italy warning threshold is 30%.`,
      imprevisto: 'Unexpected expense', soldiLiberi: 'Free money', trenta: '30% of income',
      tick: v => `€${v.toLocaleString('en-GB')}`,
      hitAria: (m, v) => `${m}: installments of ${v}`,
      attiveA: m => `Existing installments in ${m}`, nuovaA: m => `New installment in ${m}`,
      totaleRate: 'Total installments', totalePct: pct => `Total installments, ${pct} of income`,
      restano: 'Left after costs and installments',
      piuPesante: ' (heaviest)', nd: 'n/a',
      acquistoValutato: 'Purchase checked',
      pausaToast: 'Purchase paused for 48 hours (on this device only).',
      esiti: { rinuncia: 'I gave it up', contanti: 'Paid without installments', rate: 'I used installments' },
      diarioAria: '48-hour pause diary',
      diarioTitolo: 'Pause diary and impact indicators',
      soloBrowser: 'on this browser only',
      kpi1: 'purchases paused', kpi2: 'pauses with an outcome', kpi3: 'ended without new installments',
      pausaAttiva: h => `Pause active: ${h} h left`, pausaFinita: 'Pause over', comeAndata: 'how did it go?',
      nRate: n => `${n} installments`,
      rimuoviAria: nome => `Remove ${nome} from the diary`, rimuovi: 'Remove',
      esitoToast: 'Outcome saved: it updates the impact indicators (on this device only).',
      mancaAvviso: 'missing: “Borrowing money costs money”',
      mancaAvvisoRighe: ['missing: “Borrowing money', 'costs money”'],
      confermaRate: 'Confirm: 3 installments of €59.97', confermaSubito: 'Confirm: pay €179.90 now',
      pagamentoIntero: 'You chose to pay in full: no installments to scan.',
      scannerAuto: 'Scanner switched on automatically before confirming installments.',
      spegni: 'Switch off Scanner', avvia: 'Run Scanner on checkout',
      sondTitolo: 'Two quick questions',
      sondSub: 'Anonymous: your answers stay on this device and build the chart below.',
      sondQ1: 'Did you understand what the CCD2 Directive forbids in a checkout?',
      sondQ2: 'Do you feel more aware before paying in installments?',
      sondSi: 'Yes', sondNo: 'No',
      sondGrazie: 'Thank you: answer added to the chart.',
      sondSchema: 'Answers collected on this device',
      sondConta: n => `${n} ${n === 1 ? 'answer' : 'answers'}`,
      sondQ1breve: 'Understood what the CCD2 forbids', sondQ2breve: 'Feels more aware',
      sondAncora: 'Answer again',
      prontoTitolo: 'The Scanner is ready',
      prontoTesto: 'Tap <strong>“Run Scanner on checkout”</strong> (or try the shop’s payment button) to circle the problems live with the red and blue pencils.',
      avviaOra: 'Run Scanner now',
      pulito: 'This checkout meets the requirements of the CCD2 Directive. The Σ limit below remains, though: no shop can solve it on its own.',
      trovati: (r, b) => `The Scanner found ${r} CCD2 ${r === 1 ? 'violation' : 'violations'} (red pencil) and ${b} psychological ${b === 1 ? 'trick' : 'tricks'} (blue pencil). Click an item to highlight it on the checkout; the Σ item is the limit that remains even in compliant shops.`,
      esitoScanner: 'Scanner results', aNorma: '0 issues · Compliant', segnalazioni: n => `${n} issues`,
      legRossa: 'Red pencil: banned by CCD2', legBlu: 'Blue pencil: psychological trick',
      controlla: v => `Check ${v} with the assistant`,
      resetConferma: 'Confirm: delete everything from this browser', resetFatto: 'Local data cleared', reset: 'Clear local data',
      resetToast: 'All locally saved data has been cleared.',
      esempi: [['Luca', 'Luca: four apps open'], ['Chiara', 'Chiara: dental care'], ['Davide', 'Davide: variable income'], ['Elena', 'Elena: a purchase that holds up']],
      negozi: { moda: 'Padded jacket', tech: 'Studio Wireless Headphones', norma: 'Padded jacket (CCD2)' }
    }
  };
  const tx = (chiave, ...valori) => {
    const v = (TX[Lingua.get()] || TX.it)[chiave];
    return typeof v === 'function' ? v(...valori) : v;
  };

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

  // Nomi degli acquisti e delle rate degli esempi, in inglese (i numeri restano gli stessi)
  const NOMI_EN = {
    'Borsa università': 'University bag', 'Libri e materiale': 'Books and supplies',
    'Concerto e treno': 'Concert and train ticket', 'Giacca tecnica': 'Outdoor jacket',
    'App A · Scarpe': 'App A · Shoes', 'App B · Elettronica': 'App B · Electronics',
    'App C · Abbigliamento': 'App C · Clothing', 'App D · Viaggio': 'App D · Trip',
    'Cure dentistiche figlio': 'Son’s dental treatment', 'Bolletta luce rateizzata': 'Electricity bill in installments',
    'Lavatrice': 'Washing machine'
  };
  const traduciNome = n => (Lingua.get() === 'en' && NOMI_EN[n]) || n;

  function esempi() {
    const chiavi = ['luca', 'chiara', 'davide', 'elena'];
    return tx('esempi').map(([nome, etichetta], i) => {
      const dati = SCENARI[chiavi[i]];
      return {
        nome, etichetta,
        dati: { ...dati, acquistoNome: traduciNome(dati.acquistoNome), piani: dati.piani.map(p => ({ ...p, nome: traduciNome(p.nome) })) }
      };
    });
  }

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
  // Copia bianca delle voci dentro la pillola (le traduce Lingua.applica insieme alle originali)
  if (pfIndic) pfVoci.forEach(v => {
    const copia = v.cloneNode(true);
    ['href', 'data-sec', 'aria-current', 'id'].forEach(att => copia.removeAttribute(att));
    copia.classList.remove('is-active');
    copia.setAttribute('tabindex', '-1');
    pfIndic.appendChild(copia);
  });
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
    const sx = (tRect.left - navRect.left).toFixed(1), dx = (navRect.right - tRect.right).toFixed(1);
    pfIndic.style.clipPath = `inset(4px ${dx}px 4px ${sx}px round 999px)`;
    // l'animazione si accende solo dopo il primo posizionamento (niente scivolata all'apertura)
    if (!pfNav.classList.contains('is-pronta')) requestAnimationFrame(() => pfNav.classList.add('is-pronta'));
  }

  // Dopo un clic sul menu la pagina scorre fino alla sezione scelta e passa sopra quelle
  // intermedie: senza blocco l'osservatore le prenderebbe per attive e riporterebbe
  // l'indicatore indietro (effetto «a scatti»). Il blocco cade quando lo scorrimento si ferma.
  let navBloccata = false, navTimer = null;
  function sbloccaNavDopoScroll() {
    clearTimeout(navTimer);
    navTimer = setTimeout(() => { navBloccata = false; }, 160);
  }
  window.addEventListener('scroll', () => { if (navBloccata) sbloccaNavDopoScroll(); }, { passive: true });

  pfVoci.forEach(v => {
    v.addEventListener('click', () => {
      navBloccata = true;
      sbloccaNavDopoScroll(); // si sblocca anche se la sezione è già in vista e non si scorre
      moveNavIndic(v.dataset.sec);
    });
  });

  if ('IntersectionObserver' in window && bands.length) {
    const io = new IntersectionObserver(entries => {
      if (navBloccata) return;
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
  // I nomi delle voci cambiano larghezza con la lingua: l'indicatore si riallinea quando i font sono pronti
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveNavIndic(activeSec));
  requestAnimationFrame(() => moveNavIndic('inizio'));

  // -------------------- 3. IL TUO MESE: grafici collegati all'assistente --------------------
  let nomiMesi, nomiMesiLunghi;
  function calcolaMesi() {
    nomiMesi = S.monthNames(new Date(2026, 11, 1));
    nomiMesiLunghi = Array.from({ length: 6 }, (_, i) => new Date(2026, 11 + i, 1).toLocaleDateString(Lingua.locale(), { month: 'long' }));
  }
  Lingua.applica(); // testi fissi della pagina nella lingua salvata (italiano se non c'è scelta)
  S.impostaLingua(Lingua.get());
  calcolaMesi();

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

  const mese = { res: null, noti: new Set(), esito: false, sel: 0, ultimi: null };
  const tondo = c => S.formatEuro(Math.round(c / 100) * 100, { compact: true });

  function aggiornaMese(dati, noti, esito) {
    mese.ultimi = [dati, noti, esito]; // per ridisegnare tutto se cambia la lingua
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
      verde: [tx('regge'), '<path d="M5 13l4 4L19 7"/>'],
      giallo: [tx('reggeFatica'), '<path d="M12 8v5"/><path d="M12 16.5h.01"/>'],
      rosso: [tx('nonRegge'), '<path d="M6 6l12 12M18 6L6 18"/>']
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

    bustaTitolo.textContent = p.totaleC > 0 ? tx('bustaPicco', nomeMese) : tx('bustaMese');
    bustaSub.textContent = tx('bustaSub', S.formatEuro(entrate), res.redditoVariabile);

    const parti = [
      { k: 'fisse', nome: tx('fisse'), v: fisse, testoScuro: false },
      { k: 'attive', nome: tx('attive'), v: p.attiveC, testoScuro: false },
      { k: 'nuova', nome: tx('nuova'), v: p.nuovaC, testoScuro: true },
      { k: 'resto', nome: tx('liberi'), v: resto, testoScuro: true }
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
      marca.innerHTML = `<span>${tx('entrate')}</span>`;
      bustaBar.appendChild(marca);
    }
    bustaBar.setAttribute('aria-label', parti.map(x => `${x.nome} ${S.formatEuro(x.v)}`).join(', '));

    bustaLeg.innerHTML = parti.map(x => `<li><i class="sw sw-${x.k}"></i>${x.nome}${senzaEtichetta.has(x.k) ? ` <b>${tondo(x.v)}</b>` : ''}</li>`).join('');

    if (usato > entrate) {
      bustaNota.hidden = false;
      bustaNota.className = 'busta-nota is-neg';
      bustaNota.innerHTML = `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 8v5"/><path d="M12 16.5h.01"/><circle cx="12" cy="12" r="9"/></svg>${tx('mancano', nomeMese, S.formatEuro(usato - entrate))}`;
    } else if (mese.noti.has('fisse') && p.totaleC > 0) {
      bustaNota.hidden = false;
      bustaNota.className = 'busta-nota';
      bustaNota.innerHTML = tx('quota', S.formatPct(p.dtiPct));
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
    if (res.mesi.some(m => m.attiveC > 0)) voci.push(`<li><i class="sw sw-attive"></i>${tx('attive')}</li>`);
    if (res.acquistoC > 0) voci.push(`<li><i class="sw sw-nuova"></i>${tx('nuova')}</li>`);
    if (L.imprevisto) voci.push(`<li><i class="sw sw-imprevisto"></i>${tx('imprevisto')}</li>`);
    if (L.liberi) voci.push(`<li><i class="ln ln-liberi"></i>${tx('soldiLiberi')}</li>`);
    if (L.soglia) voci.push(`<li><i class="ln ln-soglia"></i>${tx('trenta')}</li>`);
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
      svg += `<text x="${pL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="ch-tick">${tx('tick', v)}</text>`;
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
      etichetta(yLib, vicine && yLib >= y30, `${tx('soldiLiberi')} ${tondo(res.liberoC)}`);
    }
    if (y30 !== null) {
      svg += `<line x1="${pL}" y1="${y30.toFixed(1)}" x2="${W - pR}" y2="${y30.toFixed(1)}" stroke="${COL.soglia}" stroke-width="1.5" stroke-dasharray="2 3"/>`;
      etichetta(y30, vicine && y30 > yLib, `${tx('trenta')} ${tondo(res.soglia30C)}`);
    }

    // Aree attive: mouse, tocco e tastiera
    res.mesi.forEach((m, i) => {
      svg += `<rect class="chart-hit" data-mi="${i}" tabindex="0" role="button" aria-label="${tx('hitAria', nomiMesiLunghi[i], S.formatEuro(m.totaleC))}" x="${(pL + colW * i + 4).toFixed(1)}" y="${pT - 8}" width="${(colW - 8).toFixed(1)}" height="${plotH + pB + 4}" rx="8" fill="transparent"/>`;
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
    if (mese.noti.has('piani')) celle.push([tx('attiveA', nomiMesi[m.indice - 1]), S.formatEuro(m.attiveC), '']);
    celle.push(
      [mese.noti.has('piani') ? tx('nuova') : tx('nuovaA', nomiMesi[m.indice - 1]), S.formatEuro(m.nuovaC), ''],
      [haEntrate ? tx('totalePct', S.formatPct(m.dtiPct)) : tx('totaleRate'), S.formatEuro(m.totaleC), '']
    );
    if (haEntrate && mese.noti.has('fisse')) {
      celle.push([tx('restano'), S.formatEuro(m.margineC, { plus: true }), m.margineC < 0 ? 'is-neg' : 'is-pos']);
    }
    monthDetail.innerHTML = celle.map(c => `<div class="mk-cell"><small>${c[0]}</small><strong class="${c[2]}">${c[1]}</strong></div>`).join('');
  }

  function renderChartTable(res) {
    const conMargine = mese.noti.has('entrate') && mese.noti.has('fisse');
    chartTableBody.innerHTML = res.mesi.map((m, i) => `
      <tr>
        <th scope="row">${nomiMesiLunghi[i]}${m.indice === res.picco.indice && m.totaleC > 0 ? tx('piuPesante') : ''}</th>
        <td>${S.formatEuro(m.attiveC)}</td>
        <td>${S.formatEuro(m.nuovaC)}</td>
        <td><strong>${S.formatEuro(m.totaleC)}</strong></td>
        <td>${mese.noti.has('entrate') ? S.formatPct(m.dtiPct) : tx('nd')}</td>
        <td class="${conMargine ? (m.margineC < 0 ? 'is-neg' : 'is-pos') : ''}">${conMargine ? S.formatEuro(m.margineC, { plus: true }) : tx('nd')}</td>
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
      nome: (nomeAcquisto || '').trim() || tx('acquistoValutato'),
      importoC,
      rate: nRate,
      data: new Date().toLocaleDateString(Lingua.locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    });
    savePauses(list.slice(0, 8));
    renderPauseList();
    showToast(tx('pausaToast'));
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
  const CHIAVI_ESITO = ['rinuncia', 'contanti', 'rate'];

  function renderPauseList() {
    const ESITI = tx('esiti');
    const list = loadPauses();
    if (list.length === 0) {
      pauseSlot.innerHTML = '';
      return;
    }
    const concluse = list.filter(it => ESITI[it.esito]);
    const senzaRate = concluse.filter(it => it.esito !== 'rate').length;
    const quota = concluse.length ? `${Math.round((senzaRate / concluse.length) * 100)}%` : '—';

    pauseSlot.innerHTML = `
      <div class="pause-list" aria-label="${tx('diarioAria')}">
        <div class="pause-head">
          <h4>${tx('diarioTitolo')}</h4>
          <span>${tx('soloBrowser')}</span>
        </div>
        <div class="pause-kpi">
          <div><b>${list.length}</b><span>${tx('kpi1')}</span></div>
          <div><b>${concluse.length}</b><span>${tx('kpi2')}</span></div>
          <div><b>${quota}</b><span>${tx('kpi3')}</span></div>
        </div>
        ${list.map(it => {
          const oreRestanti = Math.max(0, ORE_PAUSA - Math.floor((Date.now() - Number(it.id)) / 3600000));
          const stato = ESITI[it.esito]
            ? `<span class="pause-esito pause-esito-${it.esito}">${ESITI[it.esito]}</span>`
            : `<span class="pause-timer">${oreRestanti > 0 ? tx('pausaAttiva', oreRestanti) : tx('pausaFinita')} · ${tx('comeAndata')}</span>
               <span class="pause-scelte">
                 ${CHIAVI_ESITO.map(k => `<button type="button" class="pause-btn" data-esito="${k}" data-id="${it.id}">${ESITI[k]}</button>`).join('')}
               </span>`;
          return `
          <div class="pause-item">
            <div class="pause-info">
              <span><strong>${escapeHtml(it.nome)}</strong> · ${S.formatEuro(it.importoC)} (${tx('nRate', it.rate)}) · <span class="pause-data">${escapeHtml(it.data)}</span></span>
              <div class="pause-stato">${stato}</div>
            </div>
            <button type="button" class="pause-del" data-del-pause="${it.id}" aria-label="${tx('rimuoviAria', escapeHtml(it.nome))}">${tx('rimuovi')}</button>
          </div>`;
        }).join('')}
      </div>
    `;
    pauseSlot.querySelectorAll('[data-esito]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        savePauses(loadPauses().map(x => (x.id === id ? { ...x, esito: btn.dataset.esito } : x)));
        renderPauseList();
        showToast(tx('esitoToast'));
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


  // -------------------- 4b. DUE DOMANDE DOPO LO SCANNER (indicatore d'apprendimento) --------------------
  // Le risposte (sì/no) restano nel localStorage di questo browser e formano lo schema: niente esce dal
  // dispositivo. Per sommare le risposte di più persone serve un pilota con raccolta anonima (vedi report).
  const STORAGE_SOND = 'tutto_subito_sondaggio_v1';
  const sond = { q1: null, q2: null, fatto: false };

  function loadSond() {
    try {
      const v = JSON.parse(localStorage.getItem(STORAGE_SOND) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (_) { return []; }
  }
  function saveSond(arr) {
    try { localStorage.setItem(STORAGE_SOND, JSON.stringify(arr.slice(-500))); } catch (_) {}
  }

  function barraSond(etichetta, si, tot) {
    const pct = tot ? Math.round((si / tot) * 100) : 0;
    return `
      <div class="sond-riga">
        <div class="sond-riga-testa"><span>${etichetta}</span><b>${tot ? pct + '%' : '—'}</b></div>
        <div class="sond-barra" role="img" aria-label="${etichetta}: ${tx('sondSi')} ${si}, ${tx('sondNo')} ${tot - si}">
          <span class="sond-si" style="width:${pct}%"></span>
        </div>
        <div class="sond-legenda"><span><i class="sond-i-si"></i>${tx('sondSi')} ${si}</span><span><i class="sond-i-no"></i>${tx('sondNo')} ${tot - si}</span></div>
      </div>`;
  }

  function htmlSondaggio() {
    const lista = loadSond();
    const tot = lista.length;
    const si1 = lista.filter(r => r.q1 === 'si').length;
    const si2 = lista.filter(r => r.q2 === 'si').length;
    const scelta = (q, v) => `<button type="button" class="sond-btn${sond[q] === v ? ' is-scelto' : ''}" data-sond-q="${q}" data-sond-v="${v}" aria-pressed="${sond[q] === v}">${v === 'si' ? tx('sondSi') : tx('sondNo')}</button>`;
    const domande = sond.fatto ? `
        <p class="sond-grazie">${tx('sondGrazie')} <button type="button" class="sond-link" id="sond-ancora">${tx('sondAncora')}</button></p>` : `
        <div class="sond-domanda"><p>${tx('sondQ1')}</p><div class="sond-scelte">${scelta('q1', 'si')}${scelta('q1', 'no')}</div></div>
        <div class="sond-domanda"><p>${tx('sondQ2')}</p><div class="sond-scelte">${scelta('q2', 'si')}${scelta('q2', 'no')}</div></div>`;
    const schema = tot ? `
        <div class="sond-schema">
          <div class="sond-schema-testa"><h4>${tx('sondSchema')}</h4><span>${tx('sondConta', tot)}</span></div>
          ${barraSond(tx('sondQ1breve'), si1, tot)}
          ${barraSond(tx('sondQ2breve'), si2, tot)}
        </div>` : '';
    return `
      <div class="sondaggio" id="sondaggio">
        <h4>${tx('sondTitolo')}</h4>
        <p class="sond-sub">${tx('sondSub')}</p>
        ${domande}
        ${schema}
      </div>`;
  }

  function collegaSondaggio(contenitore) {
    contenitore.querySelectorAll('[data-sond-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        sond[btn.dataset.sondQ] = btn.dataset.sondV;
        if (sond.q1 && sond.q2) {
          saveSond([...loadSond(), { t: Date.now(), q1: sond.q1, q2: sond.q2 }]);
          sond.fatto = true;
          showToast(tx('sondGrazie'));
        }
        aggiornaSondaggio();
      });
    });
    contenitore.querySelector('#sond-ancora')?.addEventListener('click', () => {
      sond.q1 = null; sond.q2 = null; sond.fatto = false;
      aggiornaSondaggio();
    });
  }

  function aggiornaSondaggio() {
    const vecchio = document.getElementById('sondaggio');
    if (!vecchio) return;
    vecchio.outerHTML = htmlSondaggio();
    const nuovo = document.getElementById('sondaggio');
    if (nuovo) collegaSondaggio(nuovo);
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
        nota.textContent = tx('mancaAvviso');
        g.appendChild(nota);
        if (nota.getComputedTextLength && ax + 18 + nota.getComputedTextLength() > box.width - 8) {
          nota.textContent = '';
          [[tx('mancaAvvisoRighe')[0], 0], [tx('mancaAvvisoRighe')[1], 16]].forEach(riga => {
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

      const numero = document.createElementNS(ns, 'text');
      numero.setAttribute('x', String(bx));
      numero.setAttribute('y', String(by));
      numero.textContent = String(i + 1);

      g.appendChild(c);
      g.appendChild(numero);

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
    if (bfUrl) bfUrl.textContent = Lingua.get() === 'en' ? cfg.url.replace('.esempio', '.example') : cfg.url;
    shopTabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.shop === shopId)));

    const tpl = document.querySelector(cfg.tpl);
    if (!tpl || !negozioEl) return;
    negozioEl.innerHTML = '';
    const copia = tpl.content.cloneNode(true);
    const contenitore = document.createElement('div');
    contenitore.appendChild(copia);
    Lingua.applica(contenitore); // il negozio d'esempio nella lingua scelta
    while (contenitore.firstChild) negozioEl.appendChild(contenitore.firstChild);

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
        pagaBtn.textContent = radio.value === 'rate' ? tx('confermaRate') : tx('confermaSubito');
      });
    });

    pagaBtn?.addEventListener('click', () => {
      const sceltaRate = negozioEl.querySelector('[data-scelta-rate]');
      if (!sceltaRate || !sceltaRate.checked) {
        showToast(tx('pagamentoIntero'));
        return;
      }
      setScannerState(true);
      showToast(tx('scannerAuto'));
    });

    if (state.scannerOn && Scanner) {
      state.scannerTrovati = Scanner.leggi(negozioEl, Lingua.get());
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
    if (lblScanMain) lblScanMain.textContent = on ? tx('spegni') : tx('avvia');
    if (on && Scanner) {
      state.scannerTrovati = Scanner.leggi(negozioEl, Lingua.get());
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
          <h3>${tx('prontoTitolo')}</h3>
          <p>${tx('prontoTesto')}</p>
          <button type="button" class="btn btn-scanner" id="btn-scan-empty">${tx('avviaOra')}</button>
        </div>
      `;
      document.getElementById('btn-scan-empty')?.addEventListener('click', () => setScannerState(true));
      return;
    }

    const rosse = state.scannerTrovati.filter(t => t.matita === 'rossa').length;
    const blu = state.scannerTrovati.filter(t => t.matita === 'blu').length;
    const cfg = SHOPS[state.activeShop] || SHOPS.moda;
    const isClean = rosse + blu === 0;

    const sintesi = isClean ? tx('pulito') : tx('trovati', rosse, blu);

    scannerPanel.innerHTML = `
      <div class="sp-head">
        <h3>${tx('esitoScanner')}</h3>
        <span class="${isClean ? 'sp-badge-ok' : 'sp-badge-warn'}">${isClean ? tx('aNorma') : tx('segnalazioni', rosse + blu)}</span>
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
        <span><i style="background:#C02B25"></i>${tx('legRossa')}</span>
        <span><i style="background:#2552C7"></i>${tx('legBlu')}</span>
      </div>
      <div class="sp-footer-cta">
        <button type="button" class="btn btn-subtle" id="btn-carry-to-sim">${tx('controlla', S.formatEuro(Math.round(cfg.prezzo * 100)).replace(/\u00A0/g, ' '))}</button>
      </div>
      ${htmlSondaggio()}
    `;
    collegaSondaggio(scannerPanel);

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
      assistente?.avviaConAcquisto({ nome: tx('negozi')[state.activeShop] || cfg.nome, importo: cfg.prezzo, rate: 3 });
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
      btnResetDati.textContent = tx('resetConferma');
      setTimeout(() => {
        if (state.resetConfirm) {
          state.resetConfirm = false;
          btnResetDati.textContent = tx('reset');
        }
      }, 6000);
      return;
    }
    try { localStorage.removeItem(STORAGE_PAUSE); localStorage.removeItem(STORAGE_SOND); } catch (_) {}
    sond.q1 = null; sond.q2 = null; sond.fatto = false;
    aggiornaSondaggio();
    state.resetConfirm = false;
    btnResetDati.textContent = tx('resetFatto');
    renderPauseList();
    showToast(tx('resetToast'));
    setTimeout(() => { btnResetDati.textContent = tx('reset'); }, 2500);
  });

  // -------------------- 6. ASSISTENTE DEL MESE (stesso motore dei test) --------------------
  const assistente = window.Assistente ? window.Assistente.monta(document.getElementById('as-chat'), {
    S,
    lingua: Lingua.get,
    mesi: () => nomiMesiLunghi,
    esempi,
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

  // -------------------- 7. CAMBIO LINGUA --------------------
  // Ridisegna ogni parte scritta dal codice; i testi fissi della pagina li cambia lingua.js.
  function cambiaLingua(l) {
    S.impostaLingua(l);
    calcolaMesi();
    if (mese.ultimi) aggiornaMese(...mese.ultimi);
    renderPauseList();
    mountShop(state.activeShop);
    if (lblScanMain) lblScanMain.textContent = state.scannerOn ? tx('spegni') : tx('avvia');
    if (btnResetDati && !state.resetConfirm) btnResetDati.textContent = tx('reset');
    assistente?.cambiaLingua();
    requestAnimationFrame(() => moveNavIndic(activeSec));
  }
  Lingua.suCambio(cambiaLingua);
  document.querySelectorAll('[data-lingua]').forEach(b => {
    b.addEventListener('click', () => Lingua.imposta(b.getAttribute('data-lingua')));
  });

  // Avvio iniziale
  renderPauseList();
  mountShop('moda');
})();
