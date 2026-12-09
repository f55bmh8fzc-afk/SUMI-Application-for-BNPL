/* Conversazioni complete con l'Assistente del mese, senza browser: node tests/conversazioni.test.js
   Una pagina finta (solo ciò che serve alla chat) permette di premere pulsanti e scrivere risposte.
   Dopo OGNI azione si controlla che l'assistente abbia risposto, che ci siano risposte rapide
   e che nessun testo contenga "undefined" o "NaN". A fine conversazione i dati raccolti vengono
   confrontati con quelli attesi e l'esito mostrato con quello calcolato dal motore. */
'use strict';
const assert = require('node:assert/strict');
const S = require('../js/calcolo.js');
const A = require('../js/assistente.js');

// ---------- Pagina finta ----------
class Nodo {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.parent = null; this.className = ''; this._html = '';
    this.textContent = ''; this.value = ''; this.hidden = false; this.disabled = false; this.type = '';
    this.style = {}; this.ascoltatori = {}; this.scrollTop = 0; this.scrollHeight = 0; this.offsetTop = 0;
    const self = this;
    this.classList = { contains: c => self.className.split(/\s+/).includes(c) };
  }
  set innerHTML(v) { this._html = v; if (v === '') { this.children.forEach(c => { c.parent = null; }); this.children = []; } }
  get innerHTML() { return this._html; }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  remove() { if (this.parent) { this.parent.children = this.parent.children.filter(x => x !== this); this.parent = null; } }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  addEventListener(tipo, fn) { (this.ascoltatori[tipo] = this.ascoltatori[tipo] || []).push(fn); }
  emetti(tipo) { (this.ascoltatori[tipo] || []).forEach(fn => fn({ preventDefault() {} })); }
  querySelectorAll(sel) { return this.children.filter(c => c.classList.contains(sel.replace(/^\./, ''))); }
  focus() {}
}
global.window = { matchMedia: () => ({ matches: true }) }; // movimento ridotto: nessuna attesa tra i messaggi
global.document = { createElement: tag => new Nodo(tag) };

const MESI = ['dicembre', 'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio'];
const SCENARI = {
  elena: { reddito: 1050, redditoVariabile: false, redditoMagro: 1050, speseFisse: 620, piani: [{ nome: 'Libri e materiale', rata: 39, mesiResidui: 2 }], acquistoImporto: 165, acquistoNome: 'Borsa università', acquistoRate: 3, spesaNecessaria: false, imprevisto: 200 },
  davide: { reddito: 1350, redditoVariabile: true, redditoMagro: 1020, speseFisse: 760, piani: [{ nome: 'Smartphone', rata: 48.5, mesiResidui: 3 }, { nome: 'Giacca tecnica', rata: 42, mesiResidui: 2 }], acquistoImporto: 270, acquistoNome: 'Concerto e treno', acquistoRate: 3, spesaNecessaria: false, imprevisto: 150 },
  luca: { reddito: 1050, redditoVariabile: false, redditoMagro: 1050, speseFisse: 780, piani: [{ nome: 'App A · Scarpe', rata: 68, mesiResidui: 3 }, { nome: 'App B · Elettronica', rata: 59.9, mesiResidui: 2 }, { nome: 'App C · Abbigliamento', rata: 49.5, mesiResidui: 4 }, { nome: 'App D · Viaggio', rata: 44, mesiResidui: 1 }], acquistoImporto: 299, acquistoNome: 'Smartwatch', acquistoRate: 3, spesaNecessaria: false, imprevisto: 200 },
  chiara: { reddito: 1250, redditoVariabile: false, redditoMagro: 1250, speseFisse: 1040, piani: [{ nome: 'Bolletta luce rateizzata', rata: 62, mesiResidui: 4 }, { nome: 'Lavatrice', rata: 54, mesiResidui: 2 }], acquistoImporto: 420, acquistoNome: 'Cure dentistiche figlio', acquistoRate: 4, spesaNecessaria: true, imprevisto: 200 }
};
const ESEMPI = [
  { nome: 'Luca', etichetta: 'Luca: quattro app aperte', dati: SCENARI.luca },
  { nome: 'Chiara', etichetta: 'Chiara: cure dentistiche', dati: SCENARI.chiara },
  { nome: 'Davide', etichetta: 'Davide: entrate variabili', dati: SCENARI.davide },
  { nome: 'Elena', etichetta: 'Elena: un acquisto che regge', dati: SCENARI.elena }
];
const TITOLI = { verde: 'Il tuo mese regge', giallo: 'Regge, ma a fatica' };
const titoloAtteso = res => TITOLI[res.verdetto] || (res.spesaNecessaria ? 'Non regge: vediamo le tutele' : 'Il tuo mese non regge');

const attendi = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setTimeout(r, 0)); };
const testo = html => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

async function nuovaChat() {
  const parti = {};
  ['log', 'chips', 'form', 'input', 'passo', 'barra', 'undo', 'reset'].forEach(k => { parti[k] = new Nodo(k); });
  const radice = { querySelector: sel => parti[sel.match(/data-as="(\w+)"/)[1]] };
  const c = { parti, aggiornamenti: [], pause: [], applica: 0 };
  c.api = A.monta(radice, {
    S, mesi: MESI, esempi: ESEMPI,
    onAggiorna: (dati, noti, esito) => c.aggiornamenti.push({ dati, noti: [...noti], esito }),
    onPausa: (dati, res) => c.pause.push(res),
    onApplica: () => { c.applica++; }
  });
  await attendi();
  return c;
}

const messaggi = c => c.parti.log.children.map(m => ({ chi: m.classList.contains('as-user') ? 'utente' : 'bot', html: m.innerHTML, testo: testo(m.innerHTML) }));
const pulsanti = c => c.parti.chips.children.map(b => b.textContent);
const ultimoBot = c => messaggi(c).filter(m => m.chi === 'bot').pop();
const ultimo = c => c.aggiornamenti[c.aggiornamenti.length - 1];

// Le regole che valgono dopo ogni azione dell'utente
function controllaRisposta(c, prima, azione) {
  const dopo = messaggi(c);
  const nuovi = dopo.slice(prima);
  assert.ok(dopo.length > 0, `${azione}: la chat è vuota`);
  assert.ok(nuovi.some(m => m.chi === 'bot') || dopo.length < prima, `${azione}: l'assistente non ha risposto`);
  assert.equal(c.parti.log.querySelectorAll('.as-msg-typing').length, 0, `${azione}: è rimasto l'indicatore «sta scrivendo»`);
  assert.equal(c.parti.input.disabled, false, `${azione}: il campo di testo è rimasto bloccato`);
  assert.ok(pulsanti(c).length > 0, `${azione}: nessuna risposta rapida disponibile`);
  dopo.forEach(m => assert.ok(!/undefined|NaN|null|\[object/.test(m.testo), `${azione}: testo sporco «${m.testo.slice(0, 120)}»`));
  assert.ok(ultimoBot(c).testo.length > 0, `${azione}: messaggio vuoto`);
}

async function scrivi(c, frase) {
  const prima = c.parti.log.children.length;
  c.parti.input.value = frase;
  c.parti.form.emetti('submit');
  await attendi();
  if (frase.trim()) controllaRisposta(c, prima, `scrivo «${frase}»`);
}

async function premi(c, inizio) {
  const b = c.parti.chips.children.find(x => x.textContent.startsWith(inizio));
  assert.ok(b, `pulsante «${inizio}» assente; ci sono: ${pulsanti(c).join(' / ')}`);
  const prima = c.parti.log.children.length;
  b.emetti('click');
  await attendi();
  controllaRisposta(c, prima, `premo «${inizio}»`);
}

function controllaEsito(c, atteso) {
  const u = ultimo(c);
  assert.ok(u && u.esito, 'la conversazione non è arrivata all\'esito');
  for (const [k, v] of Object.entries(atteso)) {
    if (k === 'piani') assert.deepEqual(u.dati.piani.map(p => [p.rata, p.mesiResidui]), v, 'rate già aperte');
    else assert.deepEqual(u.dati[k], v, `campo ${k}`);
  }
  const res = S.valuta(u.dati);
  const tutto = messaggi(c).filter(m => m.chi === 'bot').map(m => m.testo).join(' | ');
  const t = titoloAtteso(res);
  assert.ok(tutto.lastIndexOf(t) >= 0, `titolo atteso «${t}» non presente`);
  assert.ok(tutto.includes(testo(S.formatEuro(res.picco.totaleC))), 'il totale del mese più pesante non è quello del motore');
  assert.equal(c.parti.passo.textContent, 'Esito');
  return res;
}

const casi = [];
const prova = (nome, fn) => casi.push([nome, fn]);

// ---------- 1. Percorsi completi ----------
prova('tutto con i pulsanti', async () => {
  const c = await nuovaChat();
  await premi(c, 'Smartphone'); await premi(c, '230'); await premi(c, '3 rate'); await premi(c, 'Sì, posso aspettare');
  await premi(c, '1.100'); await premi(c, '600'); await premi(c, 'No, nessuna'); await premi(c, '200');
  const res = controllaEsito(c, { reddito: 1100, speseFisse: 600, acquistoImporto: 230, acquistoRate: 3, spesaNecessaria: false, imprevisto: 200, piani: [] });
  assert.equal(res.verdetto, 'verde');
});

prova('tutto scritto a parole, con frasi lunghe', async () => {
  const c = await nuovaChat();
  await scrivi(c, 'vorrei un iphone da 1.200 € in 12 rate');
  assert.match(ultimoBot(c).testo, /rimandare/);
  await scrivi(c, 'non posso aspettare');
  await scrivi(c, '1.000 di stipendio più 200 dai miei');
  await scrivi(c, 'affitto 450, bollette 80, spesa 250');
  await scrivi(c, 'ne ho due');
  await scrivi(c, '45 € per 3 mesi');
  await scrivi(c, '3 rate da 60');
  await scrivi(c, 'ho finito');
  await scrivi(c, 'non lo so');
  controllaEsito(c, { acquistoImporto: 1200, acquistoRate: 12, spesaNecessaria: true, reddito: 1200, speseFisse: 780, imprevisto: 200, piani: [[45, 3], [60, 3]] });
});

prova('entrate in un intervallo e rata senza mesi', async () => {
  const c = await nuovaChat();
  await premi(c, 'Un viaggio'); await premi(c, '500'); await premi(c, '6 rate');
  await scrivi(c, 'è uno sfizio');
  await scrivi(c, 'tra 900 e 1.300');
  await scrivi(c, '800');
  await scrivi(c, 'sì, una da 50 euro');
  await scrivi(c, '2');
  await premi(c, 'Ho finito');
  await premi(c, '350');
  controllaEsito(c, { reddito: 1300, redditoMagro: 900, redditoVariabile: true, speseFisse: 800, acquistoImporto: 500, acquistoRate: 6, spesaNecessaria: false, imprevisto: 350, piani: [[50, 2]] });
});

prova('un mese senza entrate viene contato come zero', async () => {
  const c = await nuovaChat();
  await premi(c, 'Vestiti'); await scrivi(c, '150'); await scrivi(c, '4'); await scrivi(c, 'sì');
  await premi(c, 'Cambia ogni mese'); await scrivi(c, '1.300'); await scrivi(c, '0');
  await scrivi(c, '500'); await scrivi(c, 'no'); await scrivi(c, 'no');
  const res = controllaEsito(c, { reddito: 0, speseFisse: 500, acquistoImporto: 150, acquistoRate: 4, imprevisto: 0 });
  assert.equal(res.verdetto, 'rosso');
  assert.match(messaggi(c).map(m => m.testo).join(' '), /nessuna entrata/);
});

prova('nessuna entrata fin dall\'inizio', async () => {
  const c = await nuovaChat();
  await scrivi(c, 'cuffie 80'); await premi(c, '3 rate'); await premi(c, 'Sì, posso aspettare');
  await scrivi(c, 'non guadagno niente'); await scrivi(c, 'niente'); await scrivi(c, 'zero'); await scrivi(c, 'nessuno');
  const res = controllaEsito(c, { reddito: 0, speseFisse: 0, acquistoImporto: 80, imprevisto: 0 });
  assert.equal(res.verdetto, 'rosso');
});

// ---------- 2. Risposte sbagliate: l'assistente aiuta e resta sulla stessa domanda ----------
prova('risposte non valide a ogni domanda', async () => {
  const c = await nuovaChat();
  const restaSu = async (frase) => { const p = pulsanti(c).join('|'); await scrivi(c, frase); assert.equal(pulsanti(c).join('|'), p, `«${frase}» ha cambiato domanda`); };
  await restaSu('ciao'); await restaSu('?'); await restaSu('come funziona');
  await premi(c, 'Bolletta');
  await restaSu('boh'); await restaSu('0'); await restaSu('100000'); await restaSu('-');
  await scrivi(c, '120');
  await restaSu('boh'); await restaSu('zero');
  await scrivi(c, 'pago in 30 giorni');
  assert.match(ultimoBot(c).testo, /necessaria/);
  await restaSu('forse'); await restaSu('mah');
  await scrivi(c, 'sì');
  await restaSu('tanti'); await restaSu('boh');
  await scrivi(c, '1100');
  await restaSu('non so');
  await scrivi(c, '500');
  await restaSu('forse');
  await scrivi(c, 'zero');
  await restaSu('quanto?');
  await scrivi(c, 'boh');
  controllaEsito(c, { acquistoImporto: 120, acquistoRate: 1, spesaNecessaria: true, reddito: 1100, speseFisse: 500, imprevisto: 200, piani: [] });
});

prova('testo con codice HTML viene mostrato come testo', async () => {
  const c = await nuovaChat();
  await scrivi(c, '<img src=x onerror=alert(1)> cuffie');
  const html = c.parti.log.children.filter(m => m.classList.contains('as-user')).map(m => m.innerHTML).join('');
  assert.ok(!html.includes('<img'), 'il codice è stato inserito nella pagina');
  assert.ok(!messaggi(c).some(m => m.chi === 'bot' && m.html.includes('<img')), 'il nome dell\'acquisto non è stato ripulito');
});

// ---------- 3. Correggere e ricominciare ----------
prova('correggi l\'ultima risposta', async () => {
  const c = await nuovaChat();
  await premi(c, 'Smartphone'); await premi(c, '500'); await premi(c, '6 rate'); await premi(c, 'Sì, posso aspettare');
  await premi(c, '1.400'); await premi(c, '600');
  const prima = pulsanti(c).join('|');
  c.parti.undo.emetti('click'); await attendi();
  assert.match(pulsanti(c).join('|'), /400 €\|600 €\|800 €/, 'non è tornata la domanda sulle spese fisse');
  assert.notEqual(pulsanti(c).join('|'), prima);
  await premi(c, '800'); await premi(c, 'No, nessuna'); await premi(c, '150');
  controllaEsito(c, { speseFisse: 800, reddito: 1400, acquistoRate: 6 });
  c.parti.undo.emetti('click'); await attendi();
  assert.equal(ultimo(c).esito, false, 'dopo la correzione il pannello mostra ancora l\'esito');
  await premi(c, '350');
  controllaEsito(c, { imprevisto: 350 });
});

prova('ricomincia a metà conversazione', async () => {
  const c = await nuovaChat();
  await premi(c, 'Vestiti'); await premi(c, '150');
  c.parti.reset.emetti('click'); await attendi();
  assert.deepEqual(ultimo(c).noti, [], 'il pannello non si è svuotato');
  assert.match(pulsanti(c).join('|'), /Smartphone/);
  assert.equal(c.parti.passo.textContent, 'Domanda 1 di 8');
});

// ---------- 4. Esempi, scanner e domande dopo l'esito ----------
prova('i quattro casi d\'esempio danno l\'esito del motore', async () => {
  for (const e of ESEMPI) {
    const c = await nuovaChat();
    await premi(c, 'Mostrami un esempio');
    await premi(c, e.etichetta);
    const res = controllaEsito(c, { reddito: e.dati.reddito, speseFisse: e.dati.speseFisse, acquistoImporto: e.dati.acquistoImporto });
    assert.equal(res.verdetto, S.valuta(e.dati).verdetto, e.nome);
  }
  const c = await nuovaChat();
  await scrivi(c, 'fammi vedere un esempio');
  await scrivi(c, 'chiara');
  assert.equal(controllaEsito(c, {}).verdetto, 'rosso');
});

prova('arrivo dallo scanner del checkout', async () => {
  const c = await nuovaChat();
  c.api.avviaConAcquisto({ nome: 'Giubbotto imbottito', importo: 179.9, rate: 3 });
  await attendi();
  assert.match(messaggi(c)[0].testo, /scanner/);
  assert.match(pulsanti(c).join('|'), /posso aspettare/);
  await premi(c, 'Sì, posso aspettare'); await premi(c, '1.100'); await premi(c, '800'); await premi(c, 'No, nessuna'); await premi(c, '200');
  controllaEsito(c, { acquistoImporto: 179.9, acquistoRate: 3, acquistoNome: 'Giubbotto imbottito' });
});

prova('«e se…?» dopo l\'esito e pausa salvata una volta sola', async () => {
  const c = await nuovaChat();
  await premi(c, 'Mostrami un esempio'); await premi(c, 'Luca');
  await scrivi(c, 'e in 6 rate?');
  controllaEsito(c, { acquistoRate: 6 });
  await scrivi(c, 'e se costasse 150 €?');
  controllaEsito(c, { acquistoImporto: 150, acquistoRate: 6 });
  await scrivi(c, 'grazie');
  assert.match(ultimoBot(c).testo, /6 rate/);
  await premi(c, 'Metti in pausa');
  const b = c.parti.chips.children.find(x => x.textContent.startsWith('Metti in pausa'));
  assert.equal(b, undefined, 'il pulsante della pausa è rimasto');
  assert.equal(c.pause.length, 1);
  await premi(c, 'Guarda il grafico');
  assert.equal(c.applica, 1);
});

// ---------- 5. Conversazioni casuali ----------
prova('400 conversazioni casuali: c\'è sempre una risposta', async () => {
  const FRASI = ['', 'boh', '?', 'sì', 'no', 'forse', '0', '-5', '1.200', '45 € per 3 mesi', '3 rate da 60', 'ho finito', 'tra 800 e 1.200', 'non lo so',
    'cambia ogni mese', 'niente', '99999999', 'non posso aspettare', 'è necessaria', 'e in 6 rate?', 'e se costasse 80 €?', 'ciao', 'esempio', '<b>x</b>',
    'affitto 400 e bollette 90', '😀', 'x'.repeat(120), 'dodici', 'una', '12,50', 'pago in 30 giorni', 'luca', 'uso i miei numeri'];
  let seme = 42;
  const caso = n => { seme = (seme * 1103515245 + 12345) % 2147483648; return seme % n; };
  let esiti = 0;
  for (let giro = 0; giro < 400; giro++) {
    const c = await nuovaChat();
    for (let mossa = 0; mossa < 30; mossa++) {
      const r = caso(100);
      if (r < 4 && !c.parti.undo.hidden) { c.parti.undo.emetti('click'); await attendi(); continue; }
      if (r < 6) { c.parti.reset.emetti('click'); await attendi(); continue; }
      if (r < 60 && pulsanti(c).length) {
        const ch = pulsanti(c);
        const scelto = ch[caso(ch.length)];
        if (scelto.startsWith('Guarda') || scelto.startsWith('Metti')) { await premi(c, scelto); continue; }
        await premi(c, scelto);
      } else {
        await scrivi(c, FRASI[caso(FRASI.length)]);
      }
      const u = ultimo(c);
      if (u && u.esito) {
        esiti++;
        const res = S.valuta(u.dati);
        assert.ok(Number.isFinite(res.picco.totaleC) && Number.isFinite(res.liberoC), 'conti non validi');
      }
    }
  }
  assert.ok(esiti > 50, `troppo pochi esiti raggiunti (${esiti})`);
});

(async () => {
  let ok = 0;
  for (const [nome, fn] of casi) {
    try { await fn(); ok++; console.log('  ✓', nome); } catch (e) { console.log('  ✗', nome, '\n   ', e.message); }
  }
  console.log(ok === casi.length ? `OK — ${ok}/${casi.length} gruppi di conversazioni superati.` : `FALLITO — ${ok}/${casi.length}`);
  process.exit(ok === casi.length ? 0 : 1);
})();
