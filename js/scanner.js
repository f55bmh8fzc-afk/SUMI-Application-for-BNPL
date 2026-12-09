/*
 * Tutto subito, poi vediamo — Scanner reale del checkout (Matita rossa & blu)
 * Legge i testi, le caselle e gli stili calcolati della pagina di pagamento dimostrativa,
 * senza classi nascoste dedicate: quando il checkout è riscritto a norma CCD2, gli stessi
 * controlli smettono automaticamente di segnalare violazioni e trucchi.
 *   - matita rossa = pratica vietata dalla Direttiva (UE) 2023/2225 / D.Lgs. 212/2025
 *   - matita blu   = trucco psicologico (dark pattern) lecito ma fuorviante
 */
(function (root) {
  'use strict';

  var RE_CREDITO = /\b(rat[ae]|paga(re)? dopo|paga in \d|dilazion|finanziament)/i;
  var RE_AVVISO = /prendere in prestito denaro costa denaro/i;
  var RE_IMPORTO = /(\d{1,3}(?:\.\d{3})*,\d{2})\s?€/g;
  var RE_RATA_CONTESTO = /\b(oggi|al mese|\/\s?mese|a rata|rat[ae])\b/i;
  var RE_TIMER = /\b\d{1,2}:\d{2}\b/;
  var RE_URGENZA = /\b(scade|scadenza|termina|offerta lampo|ultim[ie]|entro|attiva ancora)\b/i;
  var RE_GRATIS = /(0\s?%\s*(di\s+)?interess|zero\s+(costi|interessi)|senza\s+(costi|pensieri)|gratis)/i;
  var RE_PENALI = /\b(penal[ei]|mora|ritard|sollecit)/i;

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

  function numero(txt) {
    return Number(txt.replace(/\./g, '').replace(',', '.'));
  }

  function elementi(rootEl) {
    return Array.prototype.filter.call(rootEl.querySelectorAll('*'), function (el) {
      return el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE' && visibile(el);
    });
  }

  function leggi(rootEl) {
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
      if (RE_CREDITO.test(t)) {
        risultati.push({
          id: 'preselezione',
          matita: 'rossa',
          el: etichetta || inp,
          titolo: 'Le rate sono già spuntate per te',
          testo: 'La casella del pagamento a rate è preselezionata. Dal 20 novembre 2026 la Direttiva CCD2 (art. 124.1 TUB) vieta il consenso implicito: devi sceglierlo tu con un gesto esplicito.',
          fonte: 'Art. 124.1 TUB (D.Lgs. 212/2025) · Citizens Advice, Regno Unito: il 39% ha attivato il BNPL senza accorgersene (in EBA BSG 2022)'
        });
      }
    });

    // 2. Assenza dell'avvertenza obbligatoria di legge (art. 8 CCD2 / art. 123 TUB)
    if (!RE_AVVISO.test(testoPagina)) {
      risultati.push({
        id: 'avviso',
        matita: 'rossa',
        el: riquadroRate,
        titolo: 'Manca l\'avvertenza obbligatoria sul costo del debito',
        testo: 'Ogni offerta di credito — anche a tasso zero e sotto i 200 € — deve mostrare la frase «Attenzione! Prendere in prestito denaro costa denaro». Qui manca del tutto.',
        fonte: 'Art. 8 Direttiva (UE) 2023/2225 · Art. 123 TUB'
      });
    }

    // 3. Ancoraggio sulla micro-rata: rata scritta più grande del prezzo totale
    var importi = [];
    tutti.forEach(function (el) {
      var t = testoProprio(el);
      var m;
      RE_IMPORTO.lastIndex = 0;
      while ((m = RE_IMPORTO.exec(t))) {
        importi.push({
          el: el,
          valore: numero(m[1]),
          corpo: corpo(el),
          barrato: barrato(el),
          contesto: el.textContent + ' ' + (el.parentElement ? el.parentElement.textContent : '')
        });
      }
    });
    var validi = importi.filter(function (x) { return !x.barrato; });
    if (validi.length) {
      var totale = Math.max.apply(null, validi.map(function (x) { return x.valore; }));
      var corpoTotale = Math.max.apply(null, validi.filter(function (x) { return x.valore === totale; }).map(function (x) { return x.corpo; }));
      var rate = validi.filter(function (x) { return x.valore < totale && RE_RATA_CONTESTO.test(x.contesto); });
      var piuGrande = rate.sort(function (a, b) { return b.corpo - a.corpo; })[0];
      if (piuGrande && piuGrande.corpo > corpoTotale * 1.05) {
        risultati.push({
          id: 'ancoraggio',
          matita: 'blu',
          el: piuGrande.el,
          titolo: 'La rata è scritta più in grande del prezzo totale',
          testo: 'L\'occhio si ferma sulla prima rata (' + piuGrande.corpo.toFixed(0) + ' px) invece che sul totale (' + corpoTotale.toFixed(0) + ' px): così si abbassa la percezione della spesa: chi paga con il BNPL spende in media il 6,42% in più.',
          fonte: 'Studio su un e-commerce nordico, in P. Mirto, Rivista di Diritto del Risparmio (2025)'
        });
      }
    }

    // 4. Urgenza artificiale (countdown / offerta lampo)
    var timer = null;
    tutti.forEach(function (el) {
      if (timer) return;
      var t = el.textContent || '';
      if (t.length < 130 && RE_TIMER.test(t) && RE_URGENZA.test(t)) timer = el;
    });
    if (timer) {
      risultati.push({
        id: 'urgenza',
        matita: 'blu',
        el: timer,
        titolo: 'Conto alla rovescia per toglierti tempo di riflessione',
        testo: 'Il timer spinge a decidere d\'impulso in pochi secondi, sfruttando lo sconto iperbolico: il piacere è subito, il peso delle rate arriva nei mesi successivi.',
        fonte: 'Dark pattern e bias comportamentali nel BNPL: P. Mirto, Rivista di Diritto del Risparmio (2025)'
      });
    }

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
      if (clausola) {
        risultati.push({
          id: 'gratis',
          matita: 'blu',
          el: clausola,
          titolo: '«0% interessi» in evidenza, penali nascoste in piccolo',
          testo: 'Il tasso zero vale solo se ogni rata va a buon fine. Le penali di mora (fino al 25%) sono scritte in un testo da ' + corpo(clausola).toFixed(0) + ' px: nel 90% dei contratti non risultavano chiare.',
          fonte: 'Machura-Urbaniak e Lupinu, EuCML (2023), su dati Finance Watch: 65% costi e 90% mora poco chiari'
        });
      }
    }

    // 6. Vuoto strutturale che resta anche nei checkout a norma
    risultati.push({
      id: 'isolato',
      matita: 'nota',
      el: null,
      titolo: 'Il negozio non vede le rate aperte su altre app',
      testo: 'Anche un checkout conforme alla CCD2 valuta il singolo ordine e non somma davanti ai tuoi occhi i piani già attivi altrove. Per vedere il cumulo reale chiedi all’assistente del mese, qui sopra.',
      fonte: 'Banca d\'Italia (2026): +20% probabilità BNPL tra chi ha già altri debiti'
    });

    return risultati;
  }

  root.CheckoutScanner = { leggi: leggi };
}(typeof self !== 'undefined' ? self : this));
