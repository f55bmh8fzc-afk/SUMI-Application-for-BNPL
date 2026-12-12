/*
 * Tutto subito, poi vediamo — Scanner reale del checkout (Matita rossa & blu)
 * Legge i testi, le caselle e gli stili calcolati della pagina di pagamento dimostrativa,
 * senza classi nascoste dedicate: quando il checkout è riscritto a norma CCD2, gli stessi
 * controlli smettono automaticamente di segnalare violazioni e trucchi.
 *   - matita rossa = pratica vietata dalla Direttiva (UE) 2023/2225 / D.Lgs. 212/2025
 *   - matita blu   = trucco psicologico (dark pattern) lecito ma fuorviante
 * Riconosce i negozi d'esempio sia in italiano sia in inglese; le spiegazioni escono
 * nella lingua scelta (secondo argomento di leggi: 'it' o 'en').
 */
(function (root) {
  'use strict';

  var RE_CREDITO = /\b(rat[ae]|paga(re)? dopo|paga in \d|dilazion|finanziament|installments?|pay later|pay in \d|payment plan|split (your|the) payment)/i;
  var RE_AVVISO = /prendere in prestito denaro costa denaro|borrowing money costs money/i;
  var RE_IMPORTO_IT = /(\d{1,3}(?:\.\d{3})*,\d{2})\s?€/g;   // 1.234,56 €
  var RE_IMPORTO_EN = /€\s?(\d{1,3}(?:,\d{3})*\.\d{2})/g;      // €1,234.56
  var RE_RATA_CONTESTO = /\b(oggi|al mese|\/\s?mese|a rata|rat[ae]|today|per month|a month|\/\s?month|installments?)\b/i;
  var RE_TIMER = /\b\d{1,2}:\d{2}\b/;
  var RE_URGENZA = /\b(scade|scadenza|termina|offerta lampo|ultim[ie]|entro|attiva ancora|ends|expires|flash sale|last|hurry|only today)\b/i;
  var RE_GRATIS = /(0\s?%\s*(di\s+)?interess|zero\s+(costi|interessi)|senza\s+(costi|pensieri)|gratis|0\s?%\s*interest|zero\s+(fees|interest|costs)|no\s+(fees|worries)|free)/i;
  var RE_PENALI = /\b(penal[ei]|mora|ritard|sollecit|penalt|late|default|reminder fee)/i;

  // Testi delle segnalazioni nelle due lingue
  var TESTI = {
    it: {
      preselezione: ['Le rate sono già spuntate per te',
        'La casella del pagamento a rate è preselezionata. Dal 20 novembre 2026 la Direttiva CCD2 (art. 124.1 TUB) vieta il consenso implicito: devi sceglierlo tu con un gesto esplicito.',
        'Art. 124.1 TUB (D.Lgs. 212/2025) · Citizens Advice, Regno Unito: il 39% ha attivato il BNPL senza accorgersene (in EBA BSG 2022)'],
      avviso: ['Manca l\'avvertenza obbligatoria sul costo del debito',
        'Ogni offerta di credito — anche a tasso zero e sotto i 200 € — deve mostrare la frase «Attenzione! Prendere in prestito denaro costa denaro». Qui manca del tutto.',
        'Art. 8 Direttiva (UE) 2023/2225 · Art. 123 TUB'],
      ancoraggio: ['La rata è scritta più in grande del prezzo totale',
        function (r, t) { return 'L\'occhio si ferma sulla prima rata (' + r + ' px) invece che sul totale (' + t + ' px): così si abbassa la percezione della spesa: chi paga con il BNPL spende in media il 6,42% in più.'; },
        'Studio su un e-commerce nordico, in P. Mirto, Rivista di Diritto del Risparmio (2025)'],
      urgenza: ['Conto alla rovescia per toglierti tempo di riflessione',
        'Il timer spinge a decidere d\'impulso in pochi secondi, sfruttando lo sconto iperbolico: il piacere è subito, il peso delle rate arriva nei mesi successivi.',
        'Dark pattern e bias comportamentali nel BNPL: P. Mirto, Rivista di Diritto del Risparmio (2025)'],
      gratis: ['«0% interessi» in evidenza, penali nascoste in piccolo',
        function (px) { return 'Il tasso zero vale solo se ogni rata va a buon fine. Le penali di mora (fino al 25%) sono scritte in un testo da ' + px + ' px: nel 90% dei contratti non risultavano chiare.'; },
        'Machura-Urbaniak e Lupinu, EuCML (2023), su dati Finance Watch: 65% costi e 90% mora poco chiari'],
      isolato: ['Il negozio non vede le rate aperte su altre app',
        'Anche un checkout conforme alla CCD2 valuta il singolo ordine e non somma davanti ai tuoi occhi i piani già attivi altrove. Per vedere il cumulo reale chiedi all’assistente del mese, qui sopra.',
        'Banca d\'Italia (2026): +20% probabilità BNPL tra chi ha già altri debiti']
    },
    en: {
      preselezione: ['The installments are already ticked for you',
        'The pay-in-installments box is pre-ticked. From 20 November 2026 the CCD2 Directive (art. 124.1 of the Italian Banking Act, TUB) bans implied consent: you must choose it yourself with an explicit action.',
        'Art. 124.1 TUB (Legislative Decree 212/2025) · Citizens Advice, UK: 39% activated BNPL without realising it (in EBA BSG 2022)'],
      avviso: ['The mandatory warning on the cost of credit is missing',
        'Every credit offer — even at 0% and under €200 — must show the sentence “Attention! Borrowing money costs money”. Here it is missing altogether.',
        'Art. 8 Directive (EU) 2023/2225 · Art. 123 TUB'],
      ancoraggio: ['The installment is printed larger than the total price',
        function (r, t) { return 'Your eye stops on the first installment (' + r + ' px) instead of the total (' + t + ' px), which lowers the perceived cost: people paying with BNPL spend 6.42% more on average.'; },
        'Study of a Nordic e-commerce site, in P. Mirto, Rivista di Diritto del Risparmio (2025)'],
      urgenza: ['A countdown to take away your thinking time',
        'The timer pushes you to decide on impulse within seconds, exploiting hyperbolic discounting: the pleasure comes now, the weight of the installments arrives in the following months.',
        'Dark patterns and behavioural biases in BNPL: P. Mirto, Rivista di Diritto del Risparmio (2025)'],
      gratis: ['“0% interest” in big letters, penalties hidden in small print',
        function (px) { return 'Zero interest only holds if every installment goes through. The late-payment penalties (up to 25%) are written in ' + px + ' px text: in 90% of contracts they were unclear.'; },
        'Machura-Urbaniak and Lupinu, EuCML (2023), on Finance Watch data: 65% unclear on costs, 90% on penalties'],
      isolato: ['The shop cannot see installments open on other apps',
        'Even a CCD2-compliant checkout assesses a single order and does not add up, in front of you, the plans already running elsewhere. To see the real total, ask the monthly assistant above.',
        'Bank of Italy (2026): people who already have other debts are 20% more likely to use BNPL']
    }
  };

  function testoProprio(el) {
    var t = '';
    for (var i = 0; i < el.childNodes.length; i++) {
      if (el.childNodes[i].nodeType === 3) t += el.childNodes[i].nodeValue;
    }
    return t.replace(/\s+/g, ' ').trim();
  }

  function visibile(el) {
    if (!el.getClientRects().length) return false;
    var s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
  }

  function corpo(el) {
    return parseFloat(getComputedStyle(el).fontSize) || 0;
  }

  function barrato(el) {
    for (var n = el; n; n = n.parentElement) {
      if (n.tagName === 'S' || n.tagName === 'DEL') return true;
      if ((getComputedStyle(n).textDecorationLine || '').indexOf('line-through') !== -1) return true;
    }
    return false;
  }

  function numeroIt(txt) {
    return Number(txt.replace(/\./g, '').replace(',', '.'));
  }
  function numeroEn(txt) {
    return Number(txt.replace(/,/g, ''));
  }

  function elementi(rootEl) {
    return Array.prototype.filter.call(rootEl.querySelectorAll('*'), function (el) {
      return el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE' && visibile(el);
    });
  }

  function leggi(rootEl, lingua) {
    var T = TESTI[lingua] || TESTI.it;
    var voce = function (id, matita, el, valori) {
      var x = T[id];
      return { id: id, matita: matita, el: el, titolo: x[0], testo: typeof x[1] === 'function' ? x[1].apply(null, valori || []) : x[1], fonte: x[2] };
    };
    var risultati = [];
    var tutti = elementi(rootEl);
    var testoPagina = (rootEl.innerText || rootEl.textContent || '').replace(/\s+/g, ' ');
    if (!RE_CREDITO.test(testoPagina)) return risultati;

    // Riquadro più stretto che propone il pagamento a rate
    var riquadroRate = null;
    tutti.forEach(function (el) {
      var t = el.textContent || '';
      if (RE_CREDITO.test(t) && /€/.test(t) && el.children.length > 1) {
        if (!riquadroRate || riquadroRate.contains(el)) riquadroRate = el;
      }
    });

    // 1. Casella rate già preselezionata di default (art. 124.1 TUB / CCD2)
    Array.prototype.forEach.call(rootEl.querySelectorAll('input[type="checkbox"], input[type="radio"]'), function (inp) {
      if (!visibile(inp) || !inp.defaultChecked) return;
      var etichetta = inp.closest('label') || (inp.id && rootEl.querySelector('label[for="' + inp.id + '"]'));
      var t = etichetta ? etichetta.textContent : '';
      if (RE_CREDITO.test(t)) risultati.push(voce('preselezione', 'rossa', etichetta || inp));
    });

    // 2. Assenza dell'avvertenza obbligatoria di legge (art. 8 CCD2 / art. 123 TUB)
    if (!RE_AVVISO.test(testoPagina)) risultati.push(voce('avviso', 'rossa', riquadroRate));

    // 3. Ancoraggio sulla micro-rata: rata scritta più grande del prezzo totale
    var importi = [];
    tutti.forEach(function (el) {
      var t = testoProprio(el);
      [[RE_IMPORTO_IT, numeroIt], [RE_IMPORTO_EN, numeroEn]].forEach(function (coppia) {
        var re = coppia[0], m;
        re.lastIndex = 0;
        while ((m = re.exec(t))) {
          importi.push({
            el: el,
            valore: coppia[1](m[1]),
            corpo: corpo(el),
            barrato: barrato(el),
            contesto: el.textContent + ' ' + (el.parentElement ? el.parentElement.textContent : '')
          });
        }
      });
    });
    var validi = importi.filter(function (x) { return !x.barrato; });
    if (validi.length) {
      var totale = Math.max.apply(null, validi.map(function (x) { return x.valore; }));
      var corpoTotale = Math.max.apply(null, validi.filter(function (x) { return x.valore === totale; }).map(function (x) { return x.corpo; }));
      var rate = validi.filter(function (x) { return x.valore < totale && RE_RATA_CONTESTO.test(x.contesto); });
      var piuGrande = rate.sort(function (a, b) { return b.corpo - a.corpo; })[0];
      if (piuGrande && piuGrande.corpo > corpoTotale * 1.05) {
        risultati.push(voce('ancoraggio', 'blu', piuGrande.el, [piuGrande.corpo.toFixed(0), corpoTotale.toFixed(0)]));
      }
    }

    // 4. Urgenza artificiale (countdown / offerta lampo)
    var timer = null;
    tutti.forEach(function (el) {
      if (timer) return;
      var t = el.textContent || '';
      if (t.length < 130 && RE_TIMER.test(t) && RE_URGENZA.test(t)) timer = el;
    });
    if (timer) risultati.push(voce('urgenza', 'blu', timer));

    // 5. "Zero costi / 0% interessi" in grande, penali di mora in minuscolo
    var promessa = tutti.some(function (el) { return RE_GRATIS.test(testoProprio(el)); });
    if (promessa) {
      var clausola = null;
      tutti.forEach(function (el) {
        var t = testoProprio(el);
        if (t && RE_PENALI.test(t) && corpo(el) < 12.5 && (!clausola || corpo(el) < corpo(clausola))) {
          clausola = el;
        }
      });
      if (clausola) risultati.push(voce('gratis', 'blu', clausola, [corpo(clausola).toFixed(0)]));
    }

    // 6. Vuoto strutturale che resta anche nei checkout a norma
    risultati.push(voce('isolato', 'nota', null));

    return risultati;
  }

  root.CheckoutScanner = { leggi: leggi };
}(typeof self !== 'undefined' ? self : this));
