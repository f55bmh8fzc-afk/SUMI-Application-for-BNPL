/* TUTTO SUBITO, POI VEDIAMO — Assistente del mese
   Conversazione guidata a regole, 100% locale: nessun modello generativo, nessun dato inviato.
   Parte 1 (pura, testabile con Node): lettura delle risposte scritte in italiano.
   Parte 2 (solo browser): la chat, che usa il motore di calcolo di calcolo.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Assistente = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ==================== PARTE 1 · LETTURA DELLE RISPOSTE ====================

  // Un importo: "230", "1.200", "1 200", "76,67", "€ 99.90", "1,2k"
  const RE_NUMERO = /(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:[.,](\d{1,2}))?(?!\d)(\s*k\b)?/gi;

  function aNumero(m) {
    const intero = Number(m[1].replace(/[.\s]/g, ''));
    const dec = m[2] ? Number(m[2].padEnd(2, '0')) / 100 : 0;
    let v = intero + dec;
    if (m[3]) v *= 1000;
    return v;
  }

  function leggiImporti(testo) {
    const out = [];
    const t = String(testo || '');
    let m;
    RE_NUMERO.lastIndex = 0;
    while ((m = RE_NUMERO.exec(t))) out.push(aNumero(m));
    return out;
  }

  function leggiImporto(testo) {
    const tutti = leggiImporti(testo);
    return tutti.length ? tutti[0] : null;
  }

  // Numero di rate: "3", "in 4 rate", "6 mesi", "dodici"
  const PAROLE_NUMERO = { una: 1, uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12 };

  function leggiIntero(testo) {
    const t = String(testo || '').toLowerCase();
    const m = t.match(/\d+/);
    if (m) return Number(m[0]);
    for (const [parola, n] of Object.entries(PAROLE_NUMERO)) {
      if (new RegExp(`\\b${parola}\\b`).test(t)) return n;
    }
    return null;
  }

  function leggiNumeroRate(testo) {
    const t = String(testo || '').toLowerCase();
    if (/giorn|settiman|unica soluzione|in una volta|tutto subito/.test(t) && !/\d+\s*rat/.test(t)) return 1;
    const n = leggiIntero(t);
    if (n === null || n < 1) return null;
    return Math.min(12, n);
  }

  // Un piano già aperto: "45 € per 3 mesi", "3 rate da 60", "59,90 x 2", "rata di 30 euro ancora 4 mesi"
  function leggiPiano(testo) {
    const t = String(testo || '').toLowerCase().replace(/€|euro/g, ' ');
    let m = t.match(/\b(\d+|una|due|tre|quattro|cinque|sei)\s*(?:rate|mensilit[aà])\s*(?:da|di)\s*(\d[\d.,]*)/);
    if (m) {
      return { rata: leggiImporto(m[2]), mesi: leggiIntero(m[1]) };
    }
    m = t.match(/(\d[\d.,]*)\s*(?:x|×|per)\s*(\d+)\s*(?:mes|rat)?/);
    if (m && /(?:x|×)|mes|rat/.test(m[0])) {
      return { rata: leggiImporto(m[1]), mesi: Number(m[2]) };
    }
    const mesiM = t.match(/\b(\d+|una|due|tre|quattro|cinque|sei)\s*(?:mes[ei]|rate)\b/);
    if (mesiM) {
      const resto = t.replace(mesiM[0], ' ');
      const rata = leggiImporto(resto);
      return { rata, mesi: leggiIntero(mesiM[1]) };
    }
    const rata = leggiImporto(t);
    return rata === null ? null : { rata, mesi: null };
  }

  // Sì / no
  function leggiSiNo(testo) {
    const t = String(testo || '').toLowerCase().trim();
    if (/^(assolutamente no|direi di no|per niente|proprio no)(?![a-zà-ù])/.test(t)) return false;
    if (/^(s[iì]|certo|certamente|esatto|ok|okay|va bene|giusto|yes|assolutamente|sicuro|direi di s[iì]|confermo)(?![a-zà-ù])/.test(t)) return true;
    if (/^(no|non|nessun[ao]?|niente|nulla|macch[eé])(?![a-zà-ù])/.test(t)) return false;
    return null;
  }

  // Una parola chiave è negata se «non», «nessuna» o «mica» la precede di al massimo due parole
  function negata(t, radici) {
    return new RegExp(`(?:^|[\\s,])(?:non|nessun[ao]?|mica)\\s+(?:\\S+\\s+){0,2}\\S*(?:${radici})`).test(t);
  }
  const R_NECESSARIA = 'necessari|indispensabil|urgen|obbligator|essenzial|mi serv|devo';
  const R_RINVIABILE = 'aspett|rimand|rinvi|attender|farne a meno|sfizi|capricci|superflu';

  // Natura della spesa da una risposta libera: true = necessaria, false = rinviabile, null = non chiaro.
  // «ipotesi» dice quale domanda è stata fatta, per interpretare un semplice sì/no.
  function leggiNatura(testo, ipotesi) {
    const t = String(testo || '').toLowerCase().trim();
    if (t === 'necessaria') return true;
    if (t === 'rinviabile') return false;
    if (new RegExp(R_NECESSARIA).test(t)) return !negata(t, R_NECESSARIA);
    if (new RegExp(R_RINVIABILE).test(t)) return negata(t, R_RINVIABILE);
    const sn = leggiSiNo(t);
    if (sn === null) return null;
    return ipotesi === 'necessaria' ? sn : !sn;
  }

  // Cosa si compra, scritto in una frase: «cuffie da 230 €», «smartphone 600 in 6 rate», «3 rate da 100»
  const R_NUMERO_PAROLA = '\\d{1,2}|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici';
  function leggiAcquisto(testo) {
    let t = String(testo || '').trim();
    let rate = null;
    let importo = null;
    const basso = t.toLowerCase();
    const perRata = basso.match(new RegExp(`\\b(${R_NUMERO_PAROLA})\\s*rat[ae]\\s*(?:da|di)\\s*(\\d[\\d.,]*)`));
    if (perRata) {
      rate = leggiIntero(perRata[1]);
      const r = leggiImporto(perRata[2]);
      if (r !== null && rate) importo = Math.round(r * rate * 100) / 100;
      t = t.slice(0, perRata.index) + ' ' + t.slice(perRata.index + perRata[0].length);
    } else {
      const inRate = basso.match(new RegExp(`\\b(?:in\\s+)?(${R_NUMERO_PAROLA})\\s*rat[ae]\\b`));
      if (inRate) {
        rate = leggiIntero(inRate[1]);
        t = t.slice(0, inRate.index) + ' ' + t.slice(inRate.index + inRate[0].length);
      }
      importo = leggiImporto(t);
    }
    let nome = t.replace(/(?:€|euro)?\s*\d[\d.,]*\s*(?:k\b|€|euro)?/gi, ' ').replace(/\s+/g, ' ').trim();
    nome = nome.replace(/^(?:vorrei|voglio|devo|mi serve|mi servirebbe|penso di)\s+(?:comprare|prendere|acquistare|pagare)?\s*/i, '');
    let prima;
    do { prima = nome; nome = nome.replace(/[\s,.:;-]*\b(?:da|a|per|di|in|al|che costa|costa|costano|a rate|circa|sui|sulle)$/i, '').trim(); } while (nome !== prima);
    return { nome, importo, rate: rate && rate > 0 ? rate : null };
  }

  // Entrate: una cifra, un intervallo («tra 900 e 1.300») oppure una somma («1.000 più 200 dai miei»)
  function leggiEntrate(testo) {
    const t = String(testo || '').toLowerCase().trim();
    const valori = leggiImporti(t).filter(v => v >= 50);
    const variabile = entrateVariabili(t);
    if (valori.length >= 2) {
      const intervallo = variabile || /\b(?:tra|fra)\s+\d|\bda\s+\d[\d.,]*\s*(?:€|euro)?\s+a\s+\d|\d\s*[-–]\s*\d|\boppure\b|\bo\s+\d/.test(t);
      if (intervallo) return { reddito: Math.max(...valori), magro: Math.min(...valori), variabile: true };
      const somma = Math.round(valori.reduce((a, b) => a + b, 0) * 100) / 100;
      return { reddito: somma, magro: somma, variabile: false, somma: true };
    }
    if (valori.length === 1) return { reddito: valori[0], magro: valori[0], variabile, chiediMagro: variabile };
    if (variabile) return { variabile: true, chiediTipico: true };
    if (/^(?:0|zero|niente|nulla|nessun[ao]?)(?![\d.,])/.test(t) || /non ho entrat|non guadagno|disoccupat|senza (?:entrate|lavoro|stipendio)/.test(t)) return { zero: true };
    return null;
  }

  // Spese fisse: se l'utente elenca più voci («affitto 450, bollette 80») le somma
  function leggiSpese(testo) {
    const t = String(testo || '').toLowerCase().trim();
    const valori = leggiImporti(t);
    if (valori.length) return Math.round(valori.reduce((a, b) => a + b, 0) * 100) / 100;
    if (/^(?:niente|nulla|nessun[ao]?|zero)\b/.test(t)) return 0;
    return null;
  }

  // Rate già aperte: sì / no anche detto in altri modi («ne ho due», «zero», «non ne ho»)
  function leggiRispostaPiani(testo) {
    const t = String(testo || '').toLowerCase().trim();
    if (/^(?:0|zero)\b|\bnon ne ho\b/.test(t)) return false;
    const sn = leggiSiNo(t);
    if (sn !== null) return sn;
    if (/\bne ho\b|\bho\s+(?:gi[aà]\s+)?(?:delle|alcune|qualche|un paio|una|due|tre|quattro|\d+)\b|\bqualcuna\b|\balcune\b|\bun paio\b/.test(t)) return true;
    if (/\bnessun[ao]?\b|\bniente\b/.test(t)) return false;
    return null;
  }

  // Imprevisto: una cifra, «nessuno» (= 0) oppure «non so» (= valore tipico)
  function leggiImprevisto(testo) {
    const t = String(testo || '').toLowerCase().trim();
    if (/non (?:lo )?so|\bboh\b|dipende|non saprei|scegli tu|decidi tu/.test(t)) return 'tipico';
    const v = leggiImporto(t);
    if (v !== null) return v;
    if (/^(?:no|non|nessun|niente|zero|nulla)/.test(t)) return 0;
    return null;
  }

  // Natura della spesa dalle parole usate
  const NECESSARIE = /\b(medic|dentist|denti\b|visit|cure\b|curare|farmac|salute|ospedal|terapi|occhial|analisi|bollett|luce\b|gas\b|acqua\b|affitto|caldaia|riscaldament|condomin|frigo|lavatric|asilo|retta\b|mensa\b|alimentari|tasse universitarie|libri scolastici)/i;
  const RINVIABILI = /\b(smartphone|telefon|iphone|cellular|vestit|scarp|giubbott|giacc|borsa\b|borse\b|zaino|viagg|vacanz|weekend|concert|bigliett|console|playstation|xbox|cuffie|auricolar|tv\b|televisor|regal|orologi|smartwatch|profum|gioc|sneaker|tablet|computer|pc\b|portatil|bici|monopattin|abbigliament|moda\b|cena\b|ristorant|festival)/i;

  function inferisciNatura(testo) {
    const t = String(testo || '');
    if (NECESSARIE.test(t)) return 'necessaria';
    if (RINVIABILI.test(t)) return 'rinviabile';
    return null;
  }

  function entrateVariabili(testo) {
    return /(cambia|variabil|dipende|non fiss|a volte|irregolar|stagional)/i.test(String(testo || ''));
  }

  function chiudiElenco(testo) {
    return /^(no\b|basta|finito|ho finito|fine|nessun|niente|stop|fatto)/i.test(String(testo || '').trim());
  }

  const parser = {
    leggiImporti, leggiImporto, leggiIntero, leggiNumeroRate, leggiPiano, leggiSiNo, inferisciNatura, entrateVariabili, chiudiElenco,
    leggiNatura, leggiAcquisto, leggiEntrate, leggiSpese, leggiRispostaPiani, leggiImprevisto
  };

  // ==================== PARTE 2 · LA CHAT (solo browser) ====================

  const LINK = {
    antiusura: 'https://www.dt.mef.gov.it/it/attivita_istituzionali/sistema_bancario_finanziario/anti_usura/fondi_usura/',
    occ: 'https://giustizia.it/giustizia/page/it/organismi_composizione_crisi_da_sovraindebitamento',
    bonus: 'https://www.arera.it/consumatori/bonus-sociale/bonus-sociale-per-disagio-economico/quali-sono-i-requisiti',
    educazione: 'https://www.quellocheconta.gov.it/'
  };

  const PASSI_TOTALI = 8;
  const IMPORTO_MAX = 20000;

  function monta(rootEl, opz) {
    if (!rootEl || typeof document === 'undefined') return null;
    const S = opz.S;
    const nomiMesi = opz.mesi || ['Mese 1', 'Mese 2', 'Mese 3', 'Mese 4', 'Mese 5', 'Mese 6'];
    const riduciMoto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const logEl = rootEl.querySelector('[data-as="log"]');
    const chipsEl = rootEl.querySelector('[data-as="chips"]');
    const formEl = rootEl.querySelector('[data-as="form"]');
    const inputEl = rootEl.querySelector('[data-as="input"]');
    const passoEl = rootEl.querySelector('[data-as="passo"]');
    const barraEl = rootEl.querySelector('[data-as="barra"]');
    const undoEl = rootEl.querySelector('[data-as="undo"]');
    const resetEl = rootEl.querySelector('[data-as="reset"]');

    let d;          // risposte raccolte
    let noti = new Set(); // quali risposte sono già arrivate (per il pannello «Il tuo mese»)
    let passo;      // domanda corrente
    let storia;     // istantanee per «Correggi l'ultima risposta»
    let inAttesa = null;
    let pianoInSospeso = null;
    let coda = [];
    let inCorso = false;
    let ultimeChips = [];
    let numeroPasso = 0;

    const eur = (v) => S.formatEuro(S.toCents(v));
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    function nuovoStato() {
      return {
        acquistoNome: '', acquistoImporto: 0, acquistoRate: 3, naturaIpotesi: null, spesaNecessaria: false,
        reddito: 0, redditoVariabile: false, redditoMagro: 0, speseFisse: 0, piani: [], imprevisto: 200
      };
    }

    function scorri(el) {
      logEl.scrollTop = el ? Math.max(0, el.offsetTop - logEl.offsetTop - 8) : logEl.scrollHeight;
    }

    function bolla(html, chi, extraClasse) {
      const el = document.createElement('div');
      el.className = `as-msg as-${chi}${extraClasse ? ' ' + extraClasse : ''}`;
      el.innerHTML = html;
      logEl.appendChild(el);
      scorri();
      return el;
    }

    function chips(elenco) {
      chipsEl.innerHTML = '';
      if (elenco && elenco.length) ultimeChips = elenco;
      (elenco || []).forEach(c => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'as-chip' + (c.primario ? ' as-chip-primario' : '');
        b.textContent = c.testo;
        b.addEventListener('click', () => {
          if (c.azione) { c.azione(); return; }
          rispondi(c.valore !== undefined ? String(c.valore) : c.testo, c.testo);
        });
        chipsEl.appendChild(b);
      });
    }

    function aggiornaPasso(n) {
      const v = Math.max(0, Math.min(PASSI_TOTALI, n));
      numeroPasso = v;
      if (passoEl) passoEl.textContent = v >= PASSI_TOTALI ? 'Esito' : `Domanda ${v + 1} di ${PASSI_TOTALI}`;
      if (barraEl) barraEl.style.width = `${(v / PASSI_TOTALI) * 100}%`;
    }

    // L'assistente "scrive" con una breve pausa; i messaggi passano da una coda, uno dopo l'altro
    function dice(messaggi, elencoChips, nPasso) {
      coda.push({ messaggi: Array.isArray(messaggi) ? messaggi : [messaggi], elencoChips, nPasso });
      if (!inCorso) prossimo();
    }

    function prossimo() {
      const voce = coda.shift();
      if (!voce) { inCorso = false; return; }
      inCorso = true;
      chips([]);
      inputEl.disabled = true;
      const typing = bolla('<span class="as-typing" role="img" aria-label="L\'assistente sta scrivendo"><i></i><i></i><i></i></span>', 'bot', 'as-msg-typing');
      inAttesa = setTimeout(() => {
        typing.remove();
        const nuovi = voce.messaggi.map(m => (typeof m === 'string' ? bolla(m, 'bot') : bolla(m.html, 'bot', m.classe)));
        const larga = nuovi.find(el => el.classList.contains('as-msg-larga'));
        if (larga) scorri(larga);
        if (voce.nPasso !== undefined) aggiornaPasso(voce.nPasso);
        if (coda.length) { prossimo(); return; }
        inCorso = false;
        chips(voce.elencoChips);
        inputEl.disabled = false;
        if (undoEl) undoEl.hidden = storia.length === 0;
      }, riduciMoto ? 0 : 420);
    }

    function svuotaCoda() {
      clearTimeout(inAttesa);
      coda = [];
      inCorso = false;
      logEl.querySelectorAll('.as-msg-typing').forEach(el => el.remove());
    }

    function salvaIstantanea() {
      storia.push({
        passo,
        d: JSON.parse(JSON.stringify(d)),
        pianoInSospeso: pianoInSospeso ? { ...pianoInSospeso } : null,
        nMsg: logEl.children.length,
        chips: ultimeChips,
        numeroPasso,
        noti: [...noti]
      });
    }

    function rispondi(valore, etichetta) {
      const testo = String(valore || '').trim();
      if (!testo || inputEl.disabled) return;
      salvaIstantanea();
      bolla(esc(etichetta || testo), 'user');
      inputEl.value = '';
      gestisci(testo);
      notifica();
    }

    // Il pannello grafico si aggiorna a ogni risposta
    function notifica() {
      if (opz.onAggiorna) opz.onAggiorna(datiMotore(), new Set(noti), passo === 'esito');
    }

    // ---------- Le domande ----------
    function chiediCosa() {
      passo = 'cosa';
      dice([
        'Ciao! Prima di confermare un acquisto a rate controlliamo insieme se il tuo mese lo regge. Sono <strong>8 domande</strong> e le risposte restano su questo dispositivo.',
        'Cosa vorresti comprare?'
      ], [
        { testo: 'Smartphone' }, { testo: 'Vestiti' }, { testo: 'Un viaggio' }, { testo: 'Visita medica' }, { testo: 'Bolletta' },
        ...((opz.esempi || []).length ? [{ testo: 'Mostrami un esempio', primario: true, azione: chiediEsempio }] : [])
      ], 0);
    }

    // ---------- Casi d'esempio (gli stessi verificati con Wolfram nei test) ----------
    function chiediEsempio() {
      salvaIstantanea();
      bolla('Mostrami un esempio', 'user');
      scegliEsempio();
    }

    function scegliEsempio() {
      passo = 'esempio';
      dice('Scegli una persona: carico i suoi numeri e ti faccio vedere cosa le direi.', [
        ...opz.esempi.map(e => ({ testo: e.etichetta, azione: () => caricaEsempio(e) })),
        { testo: 'Uso i miei numeri', azione: () => { storia.pop(); ricomincia(); } }
      ], 0);
    }

    function caricaEsempio(e, giaRegistrato) {
      if (!giaRegistrato) {
        salvaIstantanea();
        bolla(esc(e.etichetta), 'user');
      }
      d = Object.assign(nuovoStato(), JSON.parse(JSON.stringify(e.dati)));
      ['nome', 'acquisto', 'rate', 'natura', 'entrate', 'fisse', 'piani', 'imprevisto'].forEach(k => noti.add(k));
      const totPiani = d.piani.reduce((t, p) => t + S.toCents(p.rata), 0);
      const entrate = d.redditoVariabile
        ? `tra ${eur(d.redditoMagro)} e ${eur(d.reddito)} al mese`
        : `${eur(d.reddito)} al mese`;
      const piani = d.piani.length
        ? `ha già <strong>${d.piani.length} ${d.piani.length === 1 ? 'rata aperta' : 'rate aperte'}</strong> per ${S.formatEuro(totPiani)} al mese`
        : 'non ha altre rate aperte';
      dice(`${esc(e.nome)} guadagna ${entrate}, spende ${eur(d.speseFisse)} di spese fisse e ${piani}. Vuole «${esc(d.acquistoNome)}» da ${eur(d.acquistoImporto)} in ${d.acquistoRate} rate${d.spesaNecessaria ? ', ed è una spesa necessaria' : ''}.`, null);
      mostraEsito();
      if (!giaRegistrato) notifica();
    }

    // Arrivo dallo Scanner del checkout: l'acquisto è già noto, si riparte dalla natura della spesa
    function avviaConAcquisto(acq) {
      svuotaCoda();
      logEl.innerHTML = '';
      d = nuovoStato();
      storia = [];
      noti = new Set(['nome', 'acquisto', 'rate']);
      pausaSalvata = false;
      pianoInSospeso = null;
      if (undoEl) undoEl.hidden = true;
      d.acquistoNome = acq.nome;
      d.acquistoImporto = acq.importo;
      d.acquistoRate = acq.rate || 3;
      d.naturaIpotesi = inferisciNatura(acq.nome);
      const rata = S.splitCents(S.toCents(d.acquistoImporto), d.acquistoRate)[0];
      notifica();
      dice(`Arrivi dallo scanner: «${esc(acq.nome)}», <strong>${eur(acq.importo)}</strong> in ${d.acquistoRate} rate, cioè ${S.formatEuro(rata)} al mese. Vediamo se il tuo mese lo regge.`, null, 3);
      chiediNatura();
    }

    function chiediPrezzo() {
      passo = 'prezzo';
      dice(`Quanto costa ${d.acquistoNome ? `«${esc(d.acquistoNome)}»` : ''} in tutto, cioè il prezzo pieno?`, [
        { testo: '80 €', valore: 80 }, { testo: '150 €', valore: 150 }, { testo: '230 € (lo scontrino medio)', valore: 230 }, { testo: '500 €', valore: 500 }
      ], 1);
    }

    function chiediRate() {
      passo = 'rate';
      dice('In quante rate te lo propongono al checkout?', [
        { testo: '3 rate', valore: 3 }, { testo: '4 rate', valore: 4 }, { testo: '6 rate', valore: 6 }, { testo: '12 rate', valore: 12 }
      ], 2);
    }

    function chiediNatura() {
      passo = 'natura';
      const domanda = d.naturaIpotesi === 'necessaria'
        ? 'Mi sembra una <strong>spesa necessaria</strong> (salute, casa, bollette). È così?'
        : 'È una spesa che potresti <strong>rimandare</strong> di qualche settimana?';
      const scelte = d.naturaIpotesi === 'necessaria'
        ? [{ testo: 'Sì, è necessaria', valore: 'necessaria' }, { testo: 'No, posso rimandarla', valore: 'rinviabile' }]
        : [{ testo: 'Sì, posso aspettare', valore: 'rinviabile' }, { testo: 'No, è necessaria', valore: 'necessaria' }];
      dice(domanda, scelte, 3);
    }

    function chiediEntrate() {
      passo = 'entrate';
      dice('Quanto ti entra in un mese normale, al netto? Stipendio, borsa di studio, aiuti della famiglia…', [
        { testo: '800 €', valore: 800 }, { testo: '1.100 €', valore: 1100 }, { testo: '1.400 €', valore: 1400 }, { testo: '1.800 €', valore: 1800 },
        { testo: 'Cambia ogni mese', valore: 'cambia' }
      ], 4);
    }

    function chiediMagro() {
      passo = 'magro';
      dice('Va bene. E nel <strong>mese più magro</strong> quanto entra? Uso quel valore per stare prudenti.', [
        { testo: '600 €', valore: 600 }, { testo: '800 €', valore: 800 }, { testo: '1.000 €', valore: 1000 }
      ], 4);
    }

    function chiediFisse() {
      passo = 'fisse';
      dice('Quanto spendi ogni mese per le <strong>spese fisse</strong>? Affitto, bollette, spesa, trasporti, abbonamenti.', [
        { testo: '400 €', valore: 400 }, { testo: '600 €', valore: 600 }, { testo: '800 €', valore: 800 }, { testo: '1.000 €', valore: 1000 }
      ], 5);
    }

    function chiediPiani() {
      passo = 'piani';
      dice('Hai già <strong>altre rate aperte</strong>, anche su app o finanziarie diverse? È proprio la somma che nessun negozio vede.', [
        { testo: 'No, nessuna', valore: 'no' }, { testo: 'Sì, ne ho', valore: 'si' }
      ], 6);
    }

    function chiediPianoDettaglio(primaVolta) {
      passo = 'pianiDettaglio';
      const msg = primaVolta
        ? 'Scrivimele una alla volta, ad esempio <em>«45 € per 3 mesi»</em> o <em>«3 rate da 60»</em>. Quando hai finito premi «Ho finito».'
        : 'Ne hai altre? Scrivile come prima, oppure premi «Ho finito».';
      dice(msg, [{ testo: 'Ho finito', valore: 'finito', primario: true }], 6);
    }

    function chiediMesiPiano() {
      passo = 'mesiPiano';
      dice(`Per quanti mesi ancora paghi i ${eur(pianoInSospeso.rata)}?`, [
        { testo: '1 mese', valore: 1 }, { testo: '2 mesi', valore: 2 }, { testo: '3 mesi', valore: 3 }, { testo: '6 o più', valore: 6 }
      ], 6);
    }

    function chiediImprevisto() {
      passo = 'imprevisto';
      dice('Ultima domanda: se nel mese più pesante arrivasse un <strong>imprevisto</strong> (dentista, multa, un guasto), quanto potrebbe costare?', [
        { testo: '150 €', valore: 150 }, { testo: '200 €', valore: 200 }, { testo: '350 €', valore: 350 }, { testo: 'Non considerarlo', valore: 0 }
      ], 7);
    }

    // ---------- Gestione delle risposte ----------
    function nonCapito(msg) {
      storia.pop();
      dice(msg, ultimeChips);
    }

    function gestisci(testo) {
      const t = testo.toLowerCase();
      switch (passo) {
        case 'cosa': {
          if (/esempi/.test(t) && (opz.esempi || []).length) { scegliEsempio(); return; }
          if (/^(?:ciao|salve|buongiorno|buonasera|hey|ehi|aiuto|help|come funziona|cosa (?:devo|posso) fare|non (?:lo )?so|boh)\b|^\?+$/.test(t)) {
            nonCapito('Scrivimi cosa vorresti comprare, anche con il prezzo (per esempio <em>«cuffie da 230 €»</em>), oppure scegli uno dei pulsanti.');
            return;
          }
          const acq = leggiAcquisto(testo);
          d.acquistoNome = acq.nome.length > 40 ? acq.nome.slice(0, 40) + '…' : acq.nome;
          d.naturaIpotesi = inferisciNatura(testo);
          noti.add('nome');
          if (acq.importo !== null && acq.importo >= 5 && acq.importo <= IMPORTO_MAX) {
            d.acquistoImporto = acq.importo;
            noti.add('acquisto');
            if (acq.rate) { confermaRate(acq.rate); return; }
            chiediRate();
            return;
          }
          if (acq.importo !== null && acq.importo > IMPORTO_MAX) dice(`Questo controllo è pensato per acquisti fino a ${eur(IMPORTO_MAX)}.`, null);
          chiediPrezzo();
          return;
        }
        case 'esempio': {
          const e = (opz.esempi || []).find(x => t.includes(x.nome.toLowerCase()));
          if (e) { caricaEsempio(e, true); return; }
          if (/mie|miei|ricominc|\bno\b/.test(t)) { ricomincia(); return; }
          nonCapito('Scegli una delle persone qui sotto, oppure «Uso i miei numeri».');
          return;
        }
        case 'prezzo': {
          const acq = leggiAcquisto(testo);
          const v = acq.importo;
          if (v === null || v < 5) { nonCapito('Non ho trovato un prezzo: scrivimi il numero, per esempio <em>230</em>.'); return; }
          if (v > IMPORTO_MAX) { nonCapito(`Questo controllo è pensato per acquisti fino a ${eur(IMPORTO_MAX)}: scrivimi un prezzo più basso.`); return; }
          d.acquistoImporto = v;
          noti.add('acquisto');
          if (acq.rate) { confermaRate(acq.rate); return; }
          chiediRate();
          return;
        }
        case 'rate': {
          const grezzo = /giorn|settiman|unica soluzione|in una volta/.test(t) && !/\d+\s*rat/.test(t) ? 1 : leggiIntero(t);
          if (!grezzo || grezzo < 1) { nonCapito('Mi serve il numero di rate, per esempio <em>3</em>.'); return; }
          confermaRate(grezzo);
          return;
        }
        case 'natura': {
          const nec = leggiNatura(testo, d.naturaIpotesi);
          if (nec === null) { nonCapito('Rispondimi con sì o no, oppure usa i pulsanti.'); return; }
          d.spesaNecessaria = nec;
          noti.add('natura');
          chiediEntrate();
          return;
        }
        case 'entrate': {
          if (testo === 'cambia') { d.redditoVariabile = true; chiediTipico(); return; }
          const e = leggiEntrate(testo);
          if (!e) { nonCapito('Scrivimi quanto entra in un mese, per esempio <em>1100</em>. Se al momento non hai entrate scrivi <em>0</em>.'); return; }
          if (e.zero) {
            d.reddito = 0; d.redditoMagro = 0; d.redditoVariabile = false;
            noti.add('entrate');
            dice('Capito, al momento non hai entrate: ogni rata andrebbe pagata con i risparmi. Ne tengo conto nell\'esito.', null);
            chiediFisse();
            return;
          }
          if (e.chiediTipico) { d.redditoVariabile = true; chiediTipico(); return; }
          d.reddito = e.reddito; d.redditoMagro = e.magro; d.redditoVariabile = e.variabile;
          noti.add('entrate');
          if (e.chiediMagro) { chiediMagro(); return; }
          if (e.somma) dice(`Ok, in tutto <strong>${eur(e.reddito)}</strong> al mese.`, null);
          else if (e.variabile) dice(`Ok: tra ${eur(e.magro)} e ${eur(e.reddito)}. Per stare prudenti conto il mese più magro.`, null);
          chiediFisse();
          return;
        }
        case 'entrateTipiche': {
          const v = leggiImporto(testo);
          if (v === null || v < 50) { nonCapito('Mi serve quanto entra in un mese normale, per esempio <em>1200</em>.'); return; }
          d.reddito = v; d.redditoMagro = v; d.redditoVariabile = true;
          noti.add('entrate');
          chiediMagro();
          return;
        }
        case 'magro': {
          const v = leggiImporto(testo);
          if (v === null && /uguale|stess|sempre|non cambia/.test(t)) {
            d.redditoMagro = d.reddito; d.redditoVariabile = false;
            dice(`Ok, conto ${eur(d.reddito)} tutti i mesi.`, null);
            chiediFisse();
            return;
          }
          const zero = v === null && /^(?:0|zero|niente|nulla|nessun)/.test(t);
          if (v === null && !zero) { nonCapito('Scrivimi quanto entra nel mese peggiore, per esempio <em>800</em> (anche <em>0</em>).'); return; }
          const magro = zero ? 0 : v;
          if (magro > d.reddito) {
            d.redditoMagro = d.reddito; d.reddito = magro;
            dice(`Ho invertito i due valori: tra ${eur(d.redditoMagro)} e ${eur(d.reddito)}. Conto il mese più magro.`, null);
          } else {
            d.redditoMagro = magro;
            if (magro === 0) dice('Con un mese senza entrate, in quel mese ogni rata andrebbe pagata con i risparmi: lo uso come riferimento prudente.', null);
          }
          chiediFisse();
          return;
        }
        case 'fisse': {
          const v = leggiSpese(testo);
          if (v === null) { nonCapito('Scrivimi quanto spendi al mese, anche a occhio, per esempio <em>600</em>. Puoi anche elencare le voci: <em>«affitto 450, bollette 80»</em>.'); return; }
          d.speseFisse = v;
          noti.add('fisse');
          const base = baseEntrate();
          const libero = base - v;
          const somma = leggiImporti(testo).length > 1 ? `In tutto fanno ${eur(v)}. ` : '';
          const commento = libero > 0
            ? `${somma}Ti restano <strong>${eur(libero)}</strong> liberi al mese prima di qualunque rata.`
            : (base === 0
              ? `${somma}Senza entrate anche le spese fisse pesano sui risparmi: ne tengo conto nell'esito.`
              : `${somma}Attenzione: le spese fisse arrivano già a coprire tutte le entrate. Ne tengo conto nell'esito.`);
          dice(commento, null);
          chiediPiani();
          return;
        }
        case 'piani': {
          const piano = leggiPiano(testo);
          if (piano && piano.rata >= 1 && piano.mesi) { aggiungiPiano(piano); return; }
          const r = testo === 'si' ? true : testo === 'no' ? false : leggiRispostaPiani(testo);
          if (r === false) { noti.add('piani'); chiediImprevisto(); return; }
          if (r === true) {
            if (piano && piano.rata >= 5 && /€|euro|rata|da\s+\d/.test(t)) { pianoInSospeso = { rata: piano.rata }; chiediMesiPiano(); return; }
            chiediPianoDettaglio(true);
            return;
          }
          nonCapito('Rispondimi sì o no: hai già altre rate aperte?');
          return;
        }
        case 'pianiDettaglio': {
          if (testo === 'finito' || chiudiElenco(testo)) { riepilogoPiani(); return; }
          const piano = leggiPiano(testo);
          if (!piano || !piano.rata || piano.rata < 1) { nonCapito('Non ho trovato la rata. Prova così: <em>«45 € per 3 mesi»</em>, oppure premi «Ho finito».'); return; }
          if (!piano.mesi) { pianoInSospeso = { rata: piano.rata }; chiediMesiPiano(); return; }
          aggiungiPiano(piano);
          return;
        }
        case 'mesiPiano': {
          let n = leggiIntero(t);
          if (!n && /pi[uù]|oltre|tanti|molti|anni|sempre/.test(t)) n = 6;
          if (!n || n < 1) { nonCapito('Mi basta il numero di mesi, per esempio <em>3</em>.'); return; }
          const rata = pianoInSospeso ? pianoInSospeso.rata : 0;
          pianoInSospeso = null;
          aggiungiPiano({ rata, mesi: n });
          return;
        }
        case 'imprevisto': {
          const v = leggiImprevisto(testo);
          if (v === null) { nonCapito('Scrivimi una cifra, per esempio <em>200</em>, oppure «non considerarlo».'); return; }
          if (v === 'tipico') {
            d.imprevisto = 200;
            dice('Uso 200 €, quanto costa in media una visita dal dentista o un piccolo guasto.', null);
          } else {
            d.imprevisto = Math.min(v, IMPORTO_MAX);
          }
          noti.add('imprevisto');
          mostraEsito();
          return;
        }
        case 'esito': {
          // «E se…?»: rifà il conto cambiando le rate o il prezzo
          const nuoveRate = /rat/.test(t) ? leggiIntero(t) : null;
          const nuovoPrezzo = !nuoveRate && /cost|prezz|€|euro|spend|pag/.test(t) ? leggiImporto(t) : null;
          if (nuoveRate && nuoveRate >= 1) {
            d.acquistoRate = Math.min(12, nuoveRate);
            dice(`Rifaccio il conto con <strong>${d.acquistoRate} ${d.acquistoRate === 1 ? 'rata' : 'rate'}</strong>${nuoveRate > 12 ? ' (il massimo che controllo)' : ''}.`, null);
            mostraEsito();
            return;
          }
          if (nuovoPrezzo !== null && nuovoPrezzo >= 5 && nuovoPrezzo <= IMPORTO_MAX) {
            d.acquistoImporto = nuovoPrezzo;
            dice(`Rifaccio il conto con un prezzo di <strong>${eur(nuovoPrezzo)}</strong>.`, null);
            mostraEsito();
            return;
          }
          dice('Posso rifare il conto se mi scrivi, per esempio, <em>«e in 6 rate?»</em> oppure <em>«e se costasse 150 €?»</em>. Per cambiare altro usa «Correggi l\'ultima risposta» o «Ricomincia».', azioniFinali(S.valuta(datiMotore())));
          return;
        }
        default:
          ricomincia();
      }
    }

    function confermaRate(grezzo) {
      const n = Math.max(1, Math.min(12, grezzo));
      d.acquistoRate = n;
      noti.add('rate');
      const nota = grezzo > 12 ? ' (considero 12 rate, il massimo che controllo)' : '';
      const rata = S.splitCents(S.toCents(d.acquistoImporto), n)[0];
      dice(n === 1
        ? `Quindi paghi <strong>${eur(d.acquistoImporto)}</strong> in un'unica soluzione${nota}: va comunque sommato a tutto il resto del mese.`
        : `Quindi la prima rata è di <strong>${S.formatEuro(rata)}</strong> al mese per ${n} mesi${nota}: sembra poco, ma va sommata a tutto il resto.`, null);
      chiediNatura();
    }

    function chiediTipico() {
      passo = 'entrateTipiche';
      dice('Capito, entrate variabili. Quanto entra in un <strong>mese normale</strong>?', [
        { testo: '900 €', valore: 900 }, { testo: '1.200 €', valore: 1200 }, { testo: '1.500 €', valore: 1500 }
      ], 4);
    }

    function baseEntrate() {
      return d.redditoVariabile ? Math.min(d.reddito, d.redditoMagro) : d.reddito;
    }

    function aggiungiPiano(piano) {
      if (d.piani.length >= 8) { riepilogoPiani(); return; }
      const mesi = Math.max(1, Math.min(6, piano.mesi));
      d.piani.push({ nome: `Rata ${d.piani.length + 1}`, rata: piano.rata, mesiResidui: mesi });
      noti.add('piani');
      const totale = d.piani.reduce((s, p) => s + S.toCents(p.rata), 0);
      dice(`Segnata: <strong>${eur(piano.rata)}</strong> al mese per ${mesi} ${mesi === 1 ? 'mese' : 'mesi'}${piano.mesi > 6 ? ' (guardo i prossimi 6)' : ''}. Finora le rate già aperte fanno <strong>${S.formatEuro(totale)}</strong> al mese.`, null);
      chiediPianoDettaglio(false);
    }

    function riepilogoPiani() {
      noti.add('piani');
      if (!d.piani.length) { chiediImprevisto(); return; }
      const totale = d.piani.reduce((s, p) => s + S.toCents(p.rata), 0);
      dice(`In tutto paghi già <strong>${S.formatEuro(totale)}</strong> al mese su ${d.piani.length} ${d.piani.length === 1 ? 'piano' : 'piani diversi'}.`, null);
      chiediImprevisto();
    }

    function datiMotore() {
      const senzaEntrate = d.redditoVariabile && d.redditoMagro === 0;
      return {
        reddito: senzaEntrate ? 0 : d.reddito,
        redditoVariabile: senzaEntrate ? false : d.redditoVariabile,
        redditoMagro: senzaEntrate ? 0 : d.redditoMagro,
        speseFisse: d.speseFisse,
        piani: d.piani.map(p => ({ ...p })),
        acquistoImporto: d.acquistoImporto,
        acquistoNome: d.acquistoNome,
        acquistoRate: d.acquistoRate,
        spesaNecessaria: d.spesaNecessaria,
        imprevisto: d.imprevisto
      };
    }

    // ---------- Esito e consiglio ----------
    function mostraEsito() {
      passo = 'esito';
      const dati = datiMotore();
      const res = S.valuta(dati);
      const mese = nomiMesi[res.picco.indice - 1];
      const titoli = {
        verde: 'Il tuo mese regge',
        giallo: 'Regge, ma a fatica',
        rosso: res.spesaNecessaria ? 'Non regge: vediamo le tutele' : 'Il tuo mese non regge'
      };
      const crit = (ok, testo) => `<li class="${ok ? 'ok' : 'no'}"><span aria-hidden="true">${ok ? '✓' : '✕'}</span>${testo}</li>`;
      const scheda = `
        <div class="as-esito as-esito-${res.verdetto}">
          <p class="as-esito-titolo">${titoli[res.verdetto]}</p>
          <p class="as-esito-sub">${res.redditoBaseC > 0
            ? `Mese più pesante: <strong>${mese}</strong>, con ${S.formatEuro(res.picco.totaleC)} di rate (${S.formatPct(res.picco.dtiPct)} delle entrate).`
            : `Mese più pesante: <strong>${mese}</strong>, con ${S.formatEuro(res.picco.totaleC)} di rate e nessuna entrata per pagarle.`}</p>
          <ul>
            ${crit(res.criteri.passaMargine, `Rate dentro i soldi liberi: restano ${S.formatEuro(res.picco.margineC, { plus: true })}`)}
            ${crit(res.criteri.passaSoglia30, res.redditoBaseC > 0 ? `Rate sotto il 30% delle entrate (soglia di Banca d'Italia): ${S.formatPct(res.picco.dtiPct)}` : 'Rate sotto il 30% delle entrate: senza entrate la soglia è zero')}
            ${crit(res.criteri.passaImprevisto, res.imprevistoC > 0 ? `Dopo un imprevisto da ${S.formatEuro(res.imprevistoC)} restano ${S.formatEuro(res.picco.dopoImprevistoC, { plus: true })}` : 'Nessun imprevisto considerato')}
          </ul>
          <a class="as-esito-come" href="#metodo">Come decido l'esito?</a>
        </div>`;
      dice([{ html: scheda, classe: 'as-msg-larga' }, consiglio(res)], azioniFinali(res), PASSI_TOTALI);
    }

    function consiglio(res) {
      const mesiR = res.mesiRisparmio;
      const risparmio = mesiR && mesiR !== Infinity
        ? `mettendo da parte il margine libero lo paghi in contanti in <strong>${mesiR} ${mesiR === 1 ? 'mese' : 'mesi'}</strong>`
        : null;
      const sposta = res.meseConsigliato
        ? `spostando l'acquisto ${/^[aeiou]/i.test(nomiMesi[res.meseConsigliato.meseIndice - 1]) ? 'ad' : 'a'} <strong>${nomiMesi[res.meseConsigliato.meseIndice - 1]}</strong> il mese più pesante scende a ${S.formatEuro(res.meseConsigliato.piccoRidottoC)}`
        : null;

      if (res.liberoC <= 0) {
        const apertura = res.redditoBaseC === 0
          ? 'Senza entrate nel mese ogni rata va pagata con i risparmi: nessuna rata è sostenibile.'
          : 'Le spese fisse coprono già tutte le entrate: qui nessuna rata è sostenibile e il problema non è questo acquisto.';
        return `${apertura} Ti conviene parlarne con qualcuno, gratis: ` +
          `<a href="${LINK.antiusura}" target="_blank" rel="noopener noreferrer">Fondazioni antiusura</a>, ` +
          `<a href="${LINK.occ}" target="_blank" rel="noopener noreferrer">Organismi di composizione della crisi</a>` +
          ` e, per luce e gas, i <a href="${LINK.bonus}" target="_blank" rel="noopener noreferrer">bonus sociali</a>.`;
      }
      if (res.spesaNecessaria && res.verdetto !== 'verde') {
        return 'È una spesa necessaria: non ti dico di rinunciare. Prima di firmare però:' +
          '<ol>' +
          '<li>chiedi un piano <strong>più lungo</strong> o una rata più bassa: dal 20 novembre 2026 il finanziatore deve valutare se puoi davvero pagarla e, se resti indietro, offrirti <strong>misure di tolleranza</strong> (art. 125-<em>decies</em> TUB);</li>' +
          `<li>se sei già in difficoltà hai diritto a una <strong>consulenza gratuita sul debito</strong> (art. 125-<em>terdecies</em> TUB): <a href="${LINK.antiusura}" target="_blank" rel="noopener noreferrer">Fondazioni antiusura</a> o <a href="${LINK.occ}" target="_blank" rel="noopener noreferrer">OCC</a>;</li>` +
          `<li>per bollette e utenze controlla i <a href="${LINK.bonus}" target="_blank" rel="noopener noreferrer">bonus sociali ARERA</a>.</li>` +
          '</ol>';
      }
      if (res.verdetto === 'verde') {
        return `Puoi permettertelo senza superare le soglie di attenzione.${risparmio ? ` Un'idea in più: ${risparmio}, senza aprire un altro impegno.` : ''}`;
      }
      const opzioni = ['una <strong>pausa di 48 ore</strong>: se tra due giorni lo vuoi ancora, ricontrolliamo'];
      if (sposta) opzioni.push(sposta);
      if (risparmio) opzioni.push(risparmio);
      const apertura = res.verdetto === 'giallo'
        ? `Le rate ci stanno, ma basta un imprevisto da ${S.formatEuro(res.imprevistoC)} per finire sotto di ${S.formatEuro(Math.abs(res.picco.dopoImprevistoC))}.`
        : (res.criteri.passaMargine
          ? 'Le rate superano il 30% delle entrate: è la soglia oltre cui Banca d\'Italia considera una famiglia finanziariamente vulnerabile.'
          : `Nel mese più pesante mancherebbero ${S.formatEuro(Math.abs(res.picco.margineC))}.`);
      return `${apertura} Ti propongo:<ol>${opzioni.map(o => `<li>${o}</li>`).join('')}</ol>`;
    }

    let pausaSalvata = false;
    function azioniFinali(res) {
      const az = [{
        testo: 'Guarda il grafico dei 6 mesi', primario: true,
        azione: () => {
          if (opz.onApplica) opz.onApplica(datiMotore());
          bolla(`Il grafico è nel pannello «Il tuo mese»: il mese più pesante, <strong>${nomiMesi[res.picco.indice - 1]}</strong>, è già selezionato. Passa sopra gli altri mesi per confrontarli.`, 'bot');
        }
      }];
      if (!res.spesaNecessaria && res.verdetto !== 'verde' && res.liberoC > 0) {
        az.push({
          testo: 'Metti in pausa 48 ore',
          azione: () => {
            if (pausaSalvata) return;
            pausaSalvata = true;
            if (opz.onPausa) opz.onPausa(datiMotore(), res);
            chips(ultimeChips.filter(c => c.testo !== 'Metti in pausa 48 ore'));
            bolla('Fatto: l\'ho messo nel <strong>diario delle pause</strong>. Tra 48 ore segna lì com\'è andata.', 'bot');
          }
        });
      }
      return az;
    }

    // ---------- Controlli ----------
    function ricomincia() {
      svuotaCoda();
      logEl.innerHTML = '';
      d = nuovoStato();
      storia = [];
      noti = new Set();
      pausaSalvata = false;
      pianoInSospeso = null;
      if (undoEl) undoEl.hidden = true;
      notifica();
      chiediCosa();
    }

    function correggi() {
      const ultima = storia.pop();
      if (!ultima) return;
      svuotaCoda();
      while (logEl.children.length > ultima.nMsg) logEl.lastElementChild.remove();
      d = ultima.d;
      noti = new Set(ultima.noti);
      passo = ultima.passo;
      pianoInSospeso = ultima.pianoInSospeso;
      aggiornaPasso(ultima.numeroPasso);
      chips(ultima.chips);
      inputEl.disabled = false;
      if (undoEl) undoEl.hidden = storia.length === 0;
      inputEl.focus({ preventScroll: true });
      notifica();
    }

    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      rispondi(inputEl.value);
    });
    undoEl?.addEventListener('click', correggi);
    resetEl?.addEventListener('click', ricomincia);

    ricomincia();
    return { ricomincia, avviaConAcquisto };
  }

  return { parser, monta, ...parser };
}));
