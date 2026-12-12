/* Test della lettura delle risposte dell'Assistente del mese: node tests/assistente.test.js */
'use strict';
const assert = require('node:assert/strict');
const A = require('../js/assistente.js');

const casi = [];
const prova = (nome, fn) => casi.push([nome, fn]);

prova('importi in formato italiano', () => {
  assert.equal(A.leggiImporto('230'), 230);
  assert.equal(A.leggiImporto('1.200 €'), 1200);
  assert.equal(A.leggiImporto('€ 76,67'), 76.67);
  assert.equal(A.leggiImporto('99.90 euro'), 99.9);
  assert.equal(A.leggiImporto('circa 1,2k'), 1200);
  assert.equal(A.leggiImporto('guadagno 1 450 al mese'), 1450);
  assert.equal(A.leggiImporto('non lo so'), null);
});

prova('più importi nella stessa frase', () => {
  assert.deepEqual(A.leggiImporti('tra 900 e 1.300 euro'), [900, 1300]);
});

prova('numero di rate', () => {
  assert.equal(A.leggiNumeroRate('in 4 rate'), 4);
  assert.equal(A.leggiNumeroRate('tre'), 3);
  assert.equal(A.leggiNumeroRate('24 mesi'), 12);
  assert.equal(A.leggiNumeroRate('boh'), null);
});

prova('piani già aperti scritti in modi diversi', () => {
  assert.deepEqual(A.leggiPiano('45 € per 3 mesi'), { rata: 45, mesi: 3 });
  assert.deepEqual(A.leggiPiano('3 rate da 60'), { rata: 60, mesi: 3 });
  assert.deepEqual(A.leggiPiano('59,90 x 2'), { rata: 59.9, mesi: 2 });
  assert.deepEqual(A.leggiPiano('rata di 30 euro ancora 4 mesi'), { rata: 30, mesi: 4 });
  assert.deepEqual(A.leggiPiano('pago 45 al mese per altri 2 mesi'), { rata: 45, mesi: 2 });
  assert.deepEqual(A.leggiPiano('70 euro'), { rata: 70, mesi: null });
  assert.equal(A.leggiPiano('ciao'), null);
});

prova('sì e no', () => {
  assert.equal(A.leggiSiNo('Sì, certo'), true);
  assert.equal(A.leggiSiNo('si'), true);
  assert.equal(A.leggiSiNo('no grazie'), false);
  assert.equal(A.leggiSiNo('nessuna'), false);
  assert.equal(A.leggiSiNo('forse'), null);
});

prova('natura della spesa dalle parole', () => {
  assert.equal(A.inferisciNatura('Visita medica'), 'necessaria');
  assert.equal(A.inferisciNatura('bolletta del gas'), 'necessaria');
  assert.equal(A.inferisciNatura('nuovo smartphone'), 'rinviabile');
  assert.equal(A.inferisciNatura('Un viaggio a Parigi'), 'rinviabile');
  assert.equal(A.inferisciNatura('qualcosa'), null);
});

prova('entrate variabili e fine elenco', () => {
  assert.equal(A.entrateVariabili('dipende dal mese'), true);
  assert.equal(A.entrateVariabili('1200'), false);
  assert.equal(A.chiudiElenco('ho finito'), true);
  assert.equal(A.chiudiElenco('45 per 3 mesi'), false);
});

prova('negazioni e sì/no sulla natura della spesa', () => {
  assert.equal(A.leggiNatura('non posso aspettare', null), true);
  assert.equal(A.leggiNatura('no, è necessaria', null), true);
  assert.equal(A.leggiNatura('non è necessaria', 'necessaria'), false);
  assert.equal(A.leggiNatura('non è urgente', null), false);
  assert.equal(A.leggiNatura('è uno sfizio', null), false);
  assert.equal(A.leggiNatura('sì', 'necessaria'), true);
  assert.equal(A.leggiNatura('sì', null), false);
  assert.equal(A.leggiNatura('boh', null), null);
});

prova('acquisto scritto in una frase', () => {
  assert.deepEqual(A.leggiAcquisto('cuffie da 230 €'), { nome: 'cuffie', importo: 230, rate: null });
  assert.deepEqual(A.leggiAcquisto('smartphone 600 in 6 rate'), { nome: 'smartphone', importo: 600, rate: 6 });
  assert.deepEqual(A.leggiAcquisto('3 rate da 100'), { nome: '', importo: 300, rate: 3 });
  assert.deepEqual(A.leggiAcquisto('vorrei comprare un divano'), { nome: 'un divano', importo: null, rate: null });
});

prova('entrate: cifra, intervallo, somma, zero', () => {
  assert.deepEqual(A.leggiEntrate('tra 900 e 1.300'), { reddito: 1300, magro: 900, variabile: true });
  assert.deepEqual(A.leggiEntrate('1.000 di stipendio più 200 dai miei'), { reddito: 1200, magro: 1200, variabile: false, somma: true });
  assert.deepEqual(A.leggiEntrate('0'), { zero: true });
  assert.deepEqual(A.leggiEntrate('niente di fisso, dipende'), { variabile: true, chiediTipico: true });
  assert.equal(A.leggiEntrate('boh'), null);
});

prova('spese fisse sommate, rate aperte, imprevisto, rate in giorni', () => {
  assert.equal(A.leggiSpese('affitto 450, bollette 80, spesa 250'), 780);
  assert.equal(A.leggiSpese('niente'), 0);
  assert.equal(A.leggiRispostaPiani('ne ho due'), true);
  assert.equal(A.leggiRispostaPiani('non ne ho'), false);
  assert.equal(A.leggiRispostaPiani('zero'), false);
  assert.equal(A.leggiImprevisto('no'), 0);
  assert.equal(A.leggiImprevisto('non lo so'), 'tipico');
  assert.equal(A.leggiNumeroRate('pago in 30 giorni'), 1);
});

// ---------- Risposte in inglese (l'assistente le accetta in entrambe le lingue) ----------
prova('inglese: importi, rate e piani', () => {
  assert.equal(A.leggiImporto('€1,200'), 1200);
  assert.equal(A.leggiImporto('230 euros'), 230);
  assert.equal(A.leggiImporto('about 1.2k'), 1200);
  assert.equal(A.leggiImporto('€76.67'), 76.67);
  assert.equal(A.leggiNumeroRate('in four installments'), 4);
  assert.equal(A.leggiNumeroRate('pay in 30 days'), 1);
  assert.deepEqual(A.leggiPiano('€45 for 3 months'), { rata: 45, mesi: 3 });
  assert.deepEqual(A.leggiPiano('3 installments of 60'), { rata: 60, mesi: 3 });
  assert.deepEqual(A.leggiAcquisto('headphones for €230 in 3 installments'), { nome: 'headphones', importo: 230, rate: 3 });
});

prova('inglese: sì/no, entrate, spese, imprevisto', () => {
  assert.equal(A.leggiSiNo('yes'), true);
  assert.equal(A.leggiSiNo('no'), false);
  assert.deepEqual(A.leggiEntrate('between 900 and 1,300'), { reddito: 1300, magro: 900, variabile: true });
  assert.deepEqual(A.leggiEntrate('1,000 salary plus 200 from my parents'), { reddito: 1200, magro: 1200, variabile: false, somma: true });
  assert.deepEqual(A.leggiEntrate('it varies'), { variabile: true, chiediTipico: true });
  assert.deepEqual(A.leggiEntrate('none'), { zero: true });
  assert.equal(A.leggiSpese('rent 450, bills 80, groceries 250'), 780);
  assert.equal(A.leggiSpese('nothing'), 0);
  assert.equal(A.leggiRispostaPiani('I have two'), true);
  assert.equal(A.leggiRispostaPiani('none'), false);
  assert.equal(A.leggiImprevisto("I don't know"), 'tipico');
  assert.equal(A.leggiImprevisto('no'), 0);
});

let ok = 0;
for (const [nome, fn] of casi) {
  try { fn(); ok++; console.log('  ✓', nome); } catch (e) { console.log('  ✗', nome, '\n   ', e.message); }
}
console.log(ok === casi.length ? `OK — ${ok}/${casi.length} gruppi di test superati.` : `FALLITO — ${ok}/${casi.length}`);
process.exit(ok === casi.length ? 0 : 1);
