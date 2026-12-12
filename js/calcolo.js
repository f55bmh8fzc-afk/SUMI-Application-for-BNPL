/* SOMMA MESE — Motore di calcolo in centesimi interi (browser + Node.js)
   Zero arrotondamenti in virgola mobile; soglia vulnerabilità 30% (Banca d'Italia). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SommaMese = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ORIZZONTE = 6;
  const SOGLIA_DTI_NUM = 3; // 3/10 = 30%
  const SOGLIA_DTI_DEN = 10;

  function toCents(eur) {
    const n = Number(eur);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.round(n * 100);
  }

  // Lingua dei numeri: 'it' = 1.200,50 € · 'en' = €1,200.50 (la cambia lingua.js)
  let lingua = 'it';
  function impostaLingua(l) { lingua = l === 'en' ? 'en' : 'it'; }

  function formatEuro(cents, opts) {
    const o = opts || {};
    const neg = cents < 0;
    const abs = Math.abs(Math.round(cents));
    const intero = Math.floor(abs / 100);
    const dec = abs % 100;
    const en = lingua === 'en';
    const intStr = intero.toString().replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : '.');
    const sign = neg ? '−' : (o.plus && cents > 0 ? '+' : '');
    const cifre = o.compact && dec === 0 ? intStr : `${intStr}${en ? '.' : ','}${String(dec).padStart(2, '0')}`;
    return en ? `${sign}€${cifre}` : `${sign}${cifre}\u00A0€`;
  }

  function formatPct(pct) {
    const s = pct.toFixed(1);
    return `${lingua === 'en' ? s : s.replace('.', ',')}%`;
  }

  function splitCents(totalCents, nRate) {
    const n = Math.max(1, Math.min(24, Math.floor(Number(nRate) || 1)));
    const tot = Math.max(0, Math.round(totalCents));
    const q = Math.floor(tot / n);
    const r = tot % n;
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push(q + (i < r ? 1 : 0));
    }
    return out;
  }

  function monthNames(startDate) {
    const nomi = lingua === 'en'
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      : ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
    const base = startDate instanceof Date ? startDate : new Date(2026, 11, 1); // Dic 2026
    const out = [];
    for (let i = 0; i < ORIZZONTE; i++) {
      const idx = (base.getMonth() + i) % 12;
      out.push(nomi[idx]);
    }
    return out;
  }

  /**
   * Valuta un bilancio su 6 mesi.
   * @param {Object} input
   *   - reddito: number (EUR, mese tipico o unico)
   *   - redditoVariabile: boolean
   *   - redditoMagro: number (EUR, usato se redditoVariabile === true)
   *   - speseFisse: number (EUR)
   *   - piani: Array<{ nome: string, rata: number (EUR), mesiResidui: number }>
   *   - acquistoImporto: number (EUR)
   *   - acquistoRate: number (1..12)
   *   - spesaNecessaria: boolean
   *   - imprevisto: number (EUR)
   */
  function valuta(input) {
    const redditoTipicoC = toCents(input.reddito);
    const redditoBaseC = input.redditoVariabile && toCents(input.redditoMagro) > 0
      ? Math.min(redditoTipicoC, toCents(input.redditoMagro))
      : redditoTipicoC;
    const fisseC = toCents(input.speseFisse);
    const liberoC = redditoBaseC - fisseC;
    const imprevistoC = toCents(input.imprevisto);
    const acquistoC = toCents(input.acquistoImporto);
    const nRate = Math.max(1, Math.min(12, Math.floor(Number(input.acquistoRate) || 3)));
    const nuovaSched = acquistoC > 0 ? splitCents(acquistoC, nRate) : [];

    const piani = Array.isArray(input.piani) ? input.piani : [];
    const mesi = [];

    for (let m = 0; m < ORIZZONTE; m++) {
      let attiveC = 0;
      let attiveCount = 0;
      for (const p of piani) {
        const rataC = toCents(p.rata);
        const rem = Math.max(0, Math.floor(Number(p.mesiResidui) || 0));
        if (rataC > 0 && rem > m) {
          attiveC += rataC;
          attiveCount++;
        }
      }
      const nuovaC = m < nuovaSched.length ? nuovaSched[m] : 0;
      const totaleC = attiveC + nuovaC;
      const margineC = liberoC - totaleC;
      const dopoImprevistoC = margineC - imprevistoC;
      const dtiPct = redditoBaseC > 0 ? (totaleC / redditoBaseC) * 100 : (totaleC > 0 ? 100 : 0);
      const oltreSoglia30 = redditoBaseC > 0
        ? (totaleC * SOGLIA_DTI_DEN > redditoBaseC * SOGLIA_DTI_NUM)
        : (totaleC > 0);

      mesi.push({
        indice: m + 1,
        attiveC,
        attiveCount,
        nuovaC,
        totaleC,
        margineC,
        dopoImprevistoC,
        dtiPct,
        oltreSoglia30,
        pianiTotali: attiveCount + (nuovaC > 0 ? 1 : 0)
      });
    }

    // Mese peggiore (massimo totale rate; a parità il primo)
    let picco = mesi[0];
    for (let i = 1; i < mesi.length; i++) {
      if (mesi[i].totaleC > picco.totaleC) picco = mesi[i];
    }

    const passaMargine = picco.margineC >= 0;
    const passaSoglia30 = !picco.oltreSoglia30;
    const passaImprevisto = picco.dopoImprevistoC >= 0;

    let verdetto = 'verde';
    if (!passaMargine || !passaSoglia30) {
      verdetto = 'rosso';
    } else if (!passaImprevisto) {
      verdetto = 'giallo';
    }

    // Quanti mesi servirebbero per risparmiare l'importo in contanti senza aprire il nuovo piano
    let mesiRisparmio = null;
    if (acquistoC > 0) {
      let accumulo = 0;
      let m = 0;
      while (accumulo < acquistoC && m < 36) {
        const attiveM = m < ORIZZONTE ? mesi[m].attiveC : 0;
        const accantonabile = liberoC - attiveM;
        if (accantonabile <= 0) {
          mesiRisparmio = Infinity;
          break;
        }
        accumulo += accantonabile;
        m++;
      }
      if (mesiRisparmio !== Infinity) {
        mesiRisparmio = accumulo >= acquistoC ? m : Infinity;
      }
    }

    // Mese alternativo più leggero per posticipare l'acquisto (se migliora il picco)
    let meseConsigliato = null;
    if (acquistoC > 0 && verdetto !== 'verde') {
      const primaRataC = nuovaSched[0] || 0;
      for (let shift = 1; shift < ORIZZONTE; shift++) {
        const totShift = mesi[shift].attiveC + primaRataC;
        if (totShift < picco.totaleC) {
          meseConsigliato = {
            meseIndice: shift + 1,
            piccoRidottoC: totShift
          };
          break;
        }
      }
    }

    return {
      redditoBaseC,
      fisseC,
      liberoC,
      imprevistoC,
      acquistoC,
      nRate,
      primaRataC: nuovaSched[0] || 0,
      spesaNecessaria: Boolean(input.spesaNecessaria),
      redditoVariabile: Boolean(input.redditoVariabile),
      mesi,
      picco,
      criteri: {
        passaMargine,
        passaSoglia30,
        passaImprevisto
      },
      verdetto,
      mesiRisparmio,
      meseConsigliato,
      soglia30C: Math.floor((redditoBaseC * SOGLIA_DTI_NUM) / SOGLIA_DTI_DEN)
    };
  }

  return {
    ORIZZONTE,
    impostaLingua,
    toCents,
    formatEuro,
    formatPct,
    splitCents,
    monthNames,
    valuta
  };
}));
