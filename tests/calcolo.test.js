'use strict';

const assert = require('node:assert/strict');
const S = require('../js/calcolo.js');

// Tutti i valori attesi sono verificati in modo indipendente con Wolfram Language (aritmetica esatta).

// 1. Divisione in centesimi esatta (230 € / 3 rate = 76,67 + 76,67 + 76,66 = 230,00 €)
{
  const r = S.splitCents(23000, 3);
  assert.deepEqual(r, [7667, 7667, 7666]);
  assert.equal(r.reduce((a, b) => a + b, 0), 23000);
}

// 2. Dimostratore apertura — OFF vs ON (scontrino medio CRIF 230 €)
{
  const base = {
    reddito: 900,
    redditoVariabile: false,
    speseFisse: 660,
    piani: [
      { nome: 'Scarpe', rata: 80, mesiResidui: 2 },
      { nome: 'Zaino', rata: 65, mesiResidui: 3 },
      { nome: 'Palestra', rata: 55, mesiResidui: 1 }
    ],
    acquistoRate: 3,
    spesaNecessaria: false,
    imprevisto: 0
  };
  const off = S.valuta({ ...base, acquistoImporto: 0 });
  assert.equal(off.liberoC, 24000);
  assert.equal(off.picco.totaleC, 20000);
  assert.equal(off.picco.margineC, 4000);
  assert.equal(Number(off.picco.dtiPct.toFixed(2)), 22.22);
  assert.equal(off.verdetto, 'verde');

  const on = S.valuta({ ...base, acquistoImporto: 230 });
  assert.equal(on.picco.totaleC, 27667);
  assert.equal(on.picco.margineC, -3667);
  assert.equal(Number(on.picco.dtiPct.toFixed(2)), 30.74);
  assert.equal(on.criteri.passaMargine, false);
  assert.equal(on.criteri.passaSoglia30, false);
  assert.equal(on.verdetto, 'rosso');
  assert.equal(on.mesiRisparmio, 3);
}

// 3. Scenario Elena, 22 anni (Verde)
{
  const res = S.valuta({
    reddito: 1050,
    redditoVariabile: false,
    speseFisse: 620,
    piani: [{ nome: 'Libri e materiale', rata: 39, mesiResidui: 2 }],
    acquistoImporto: 165,
    acquistoRate: 3,
    spesaNecessaria: false,
    imprevisto: 200
  });
  assert.equal(res.liberoC, 43000);
  assert.equal(res.picco.totaleC, 9400);
  assert.equal(res.picco.margineC, 33600);
  assert.equal(res.picco.dopoImprevistoC, 13600);
  assert.equal(Number(res.picco.dtiPct.toFixed(2)), 8.95);
  assert.equal(res.verdetto, 'verde');
  assert.equal(res.mesiRisparmio, 1);
}

// 4. Scenario Davide, 27 anni (Reddito variabile → usa mese magro 1.020 €, Giallo)
{
  const res = S.valuta({
    reddito: 1350,
    redditoVariabile: true,
    redditoMagro: 1020,
    speseFisse: 760,
    piani: [
      { nome: 'Smartphone', rata: 48.5, mesiResidui: 3 },
      { nome: 'Giacca tecnica', rata: 42, mesiResidui: 2 }
    ],
    acquistoImporto: 270,
    acquistoRate: 3,
    spesaNecessaria: false,
    imprevisto: 150
  });
  assert.equal(res.redditoBaseC, 102000);
  assert.equal(res.liberoC, 26000);
  assert.equal(res.picco.totaleC, 18050);
  assert.equal(res.picco.margineC, 7950);
  assert.equal(res.picco.dopoImprevistoC, -7050);
  assert.equal(Number(res.picco.dtiPct.toFixed(2)), 17.7);
  assert.equal(res.verdetto, 'giallo');
  assert.equal(res.mesiRisparmio, 2);
}

// 5. Scenario Luca, 25 anni (4 piani multi-app → Rosso + oltre soglia 30%)
{
  const res = S.valuta({
    reddito: 1050,
    redditoVariabile: false,
    speseFisse: 780,
    piani: [
      { nome: 'App A · Scarpe', rata: 68, mesiResidui: 3 },
      { nome: 'App B · Elettronica', rata: 59.9, mesiResidui: 2 },
      { nome: 'App C · Abbigliamento', rata: 49.5, mesiResidui: 4 },
      { nome: 'App D · Viaggio', rata: 44, mesiResidui: 1 }
    ],
    acquistoImporto: 299,
    acquistoRate: 3,
    spesaNecessaria: false,
    imprevisto: 200
  });
  assert.equal(res.picco.totaleC, 32107);
  assert.equal(res.picco.margineC, -5107);
  assert.equal(res.picco.dopoImprevistoC, -25107);
  assert.equal(Number(res.picco.dtiPct.toFixed(2)), 30.58);
  assert.equal(res.verdetto, 'rosso');
  assert.equal(res.mesiRisparmio, 4);
}

// 6. Scenario Chiara, 34 anni (Madre sola · Spesa necessaria → Rosso + Tutela CCD2)
{
  const res = S.valuta({
    reddito: 1250,
    redditoVariabile: false,
    speseFisse: 1040,
    piani: [
      { nome: 'Bolletta luce rateizzata', rata: 62, mesiResidui: 4 },
      { nome: 'Lavatrice', rata: 54, mesiResidui: 2 }
    ],
    acquistoImporto: 420,
    acquistoRate: 4,
    spesaNecessaria: true,
    imprevisto: 200
  });
  assert.equal(res.liberoC, 21000);
  assert.equal(res.picco.totaleC, 22100);
  assert.equal(res.picco.margineC, -1100);
  assert.equal(res.picco.dopoImprevistoC, -21100);
  assert.equal(Number(res.picco.dtiPct.toFixed(2)), 17.68);
  assert.equal(res.verdetto, 'rosso');
  assert.equal(res.spesaNecessaria, true);
  assert.equal(res.mesiRisparmio, 4);
}

console.log('OK — Tutti i 6 scenari verificati con Wolfram superati senza errori.');
