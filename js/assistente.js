/* TUTTO SUBITO, POI VEDIAMO — Assistente del mese
   Conversazione guidata a regole, 100% locale: nessun modello generativo, nessun dato inviato.
   Parte 1 (pura, testabile con Node): lettura delle risposte scritte in italiano o in inglese.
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

  // Un importo: "230", "1.200", "1 200", "76,67", "€ 99.90", "1,2k" e all'inglese "1,200.50"
  // Regola: punto o virgola seguiti da 3 cifre = migliaia; seguiti da 1-2 cifre = decimali.
  const RE_NUMERO = /(\d{1,3}(?:[.,\s]\d{3})+|\d+)(?:[.,](\d{1,2}))?(?!\d)(\s*k\b)?/gi;

  function aNumero(m) {
    const intero = Number(m[1].replace(/[.,\s]/g, ''));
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

  // Numero di rate: "3", "in 4 rate", "6 mesi", "dodici", "three installments"
  const PAROLE_NUMERO = {
    una: 1, uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12,
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12
  };
  const R_UNA_VOLTA = 'giorn|settiman|unica soluzione|in una volta|tutto subito|\\bday|\\bweek|one payment|single payment|in full|all at once|at once|upfront';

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
    if (new RegExp(R_UNA_VOLTA).test(t) && !/\d+\s*(?:rat|install|payment)/.test(t)) return 1;
    const n = leggiIntero(t);
    if (n === null || n < 1) return null;
    return Math.min(12, n);
  }

  // Un piano già aperto: "45 € per 3 mesi", "3 rate da 60", "59,90 x 2", "rata di 30 euro ancora 4 mesi",
  // "45 for 3 months", "3 installments of 60"
  const R_POCHI = '\\d+|una|due|tre|quattro|cinque|sei|one|two|three|four|five|six';
  function leggiPiano(testo) {
    const t = String(testo || '').toLowerCase().replace(/€|euros?/g, ' ');
    let m = t.match(new RegExp(`\\b(${R_POCHI})\\s*(?:rate|mensilit[aà]|installments?|payments?)\\s*(?:da|di|of)\\s*(\\d[\\d.,]*)`));
    if (m) {
      return { rata: leggiImporto(m[2]), mesi: leggiIntero(m[1]) };
    }
    m = t.match(/(\d[\d.,]*)\s*(?:x|×|per|for)\s*(\d+)\s*(?:mes|rat|month|install|payment)?/);
    if (m && /(?:x|×)|mes|rat|month|install|payment/.test(m[0])) {
      return { rata: leggiImporto(m[1]), mesi: Number(m[2]) };
    }
    const mesiM = t.match(new RegExp(`\\b(${R_POCHI})\\s*(?:mes[ei]|rate|months?|installments?|payments?)\\b`));
    if (mesiM) {
      const resto = t.replace(mesiM[0], ' ');
      const rata = leggiImporto(resto);
      return { rata, mesi: leggiIntero(mesiM[1]) };
    }
    const rata = leggiImporto(t);
    return rata === null ? null : { rata, mesi: null };
  }

  // Sì / no (anche in inglese)
  function leggiSiNo(testo) {
    const t = String(testo || '').toLowerCase().trim().replace(/’/g, "'");
    if (/^(assolutamente no|direi di no|per niente|proprio no|not really|not at all|no way|nope|never|i don'?t|i do not)(?![a-zà-ù])/.test(t)) return false;
    if (/^(s[iì]|certo|certamente|esatto|ok|okay|va bene|giusto|yes|yeah|yep|yup|sure|of course|definitely|correct|right|indeed|i do|assolutamente|absolutely|sicuro|direi di s[iì]|confermo)(?![a-zà-ù])/.test(t)) return true;
    if (/^(no|non|nessun[ao]?|niente|nulla|macch[eé]|nah|none|nothing)(?![a-zà-ù])/.test(t)) return false;
    return null;
  }

  // Una parola chiave è negata se «non», «nessuna», «mica» (o «not», «don't», «can't»…)
  // la precede di al massimo due parole
  function negata(t, radici) {
    return new RegExp(`(?:^|[\\s,])(?:non|nessun[ao]?|mica|not|no|don'?t|doesn'?t|isn'?t|can'?t|cannot|won'?t|never)\\s+(?:\\S+\\s+){0,2}\\S*(?:${radici})`).test(t);
  }
  const R_NECESSARIA = 'necessar|indispensabil|urgen|obbligator|essenzial|mi serv|devo|essential|need|must|have to|required|mandatory';
  const R_RINVIABILE = 'aspett|rimand|rinvi|attender|farne a meno|sfizi|capricci|superflu|wait|postpone|put off|delay|later|do without|treat|luxury|whim';

  // Natura della spesa da una risposta libera: true = necessaria, false = rinviabile, null = non chiaro.
  // «ipotesi» dice quale domanda è stata fatta, per interpretare un semplice sì/no.
  function leggiNatura(testo, ipotesi) {
    const t = String(testo || '').toLowerCase().trim().replace(/’/g, "'");
    if (t === 'necessaria') return true;
    if (t === 'rinviabile') return false;
    if (/\bunnecessar|non[- ]essential|superfluous/.test(t)) return false;
    if (new RegExp(R_NECESSARIA).test(t)) return !negata(t, R_NECESSARIA);
    if (new RegExp(R_RINVIABILE).test(t)) return negata(t, R_RINVIABILE);
    const sn = leggiSiNo(t);
    if (sn === null) return null;
    return ipotesi === 'necessaria' ? sn : !sn;
  }

  // Cosa si compra, scritto in una frase: «cuffie da 230 €», «smartphone 600 in 6 rate», «3 rate da 100»
  const R_NUMERO_PAROLA = '\\d{1,2}|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';
  const R_RATE = '(?:rat[ae]|installments?|instalments?|payments?)';
  function leggiAcquisto(testo) {
    let t = String(testo || '').trim();
    let rate = null;
    let importo = null;
    const basso = t.toLowerCase();
    const perRata = basso.match(new RegExp(`\\b(${R_NUMERO_PAROLA})\\s*${R_RATE}\\s*(?:da|di|of)\\s*(?:€\\s*)?(\\d[\\d.,]*)`));
    if (perRata) {
      rate = leggiIntero(perRata[1]);
      const r = leggiImporto(perRata[2]);
      if (r !== null && rate) importo = Math.round(r * rate * 100) / 100;
      t = t.slice(0, perRata.index) + ' ' + t.slice(perRata.index + perRata[0].length);
    } else {
      const inRate = basso.match(new RegExp(`\\b(?:in\\s+)?(${R_NUMERO_PAROLA})\\s*${R_RATE}\\b`));
      if (inRate) {
        rate = leggiIntero(inRate[1]);
        t = t.slice(0, inRate.index) + ' ' + t.slice(inRate.index + inRate[0].length);
      }
      importo = leggiImporto(t);
    }
    let nome = t.replace(/(?:€|euros?\b)?\s*\d[\d.,]*\s*(?:k\b|€|euros?\b)?/gi, ' ').replace(/\s+/g, ' ').trim();
    nome = nome.replace(/^(?:vorrei|voglio|devo|mi serve|mi servirebbe|penso di|i(?:'d| would)? like to|i want to|i want|i need to|i need|i'?m going to|i am going to|i'?m planning to)\s+(?:comprare|prendere|acquistare|pagare|buy|get|purchase|pay for)?\s*/i, '');
    nome = nome.replace(/^(?:a|an|the|some)\s+/i, '');
    let prima;
    do { prima = nome; nome = nome.replace(/[\s,.:;-]*\b(?:da|a|per|di|in|al|che costa|costa|costano|a rate|circa|sui|sulle|for|at|of|on|costs?|that costs|which costs|about|around|roughly)$/i, '').trim(); } while (nome !== prima);
    return { nome, importo, rate: rate && rate > 0 ? rate : null };
  }

  // Entrate: una cifra, un intervallo («tra 900 e 1.300») oppure una somma («1.000 più 200 dai miei»)
  function leggiEntrate(testo) {
    const t = String(testo || '').toLowerCase().trim();
    const valori = leggiImporti(t).filter(v => v >= 50);
    const variabile = entrateVariabili(t);
    if (valori.length >= 2) {
      const intervallo = variabile || /\b(?:tra|fra|between)\s+(?:€\s*)?\d|\b(?:da|from)\s+(?:€\s*)?\d[\d.,]*\s*(?:€|euros?)?\s+(?:a|to)\s+(?:€\s*)?\d|\d\s*[-–]\s*(?:€\s*)?\d|\boppure\b|\b(?:o|or)\s+(?:€\s*)?\d/.test(t);
      if (intervallo) return { reddito: Math.max(...valori), magro: Math.min(...valori), variabile: true };
      const somma = Math.round(valori.reduce((a, b) => a + b, 0) * 100) / 100;
      return { reddito: somma, magro: somma, variabile: false, somma: true };
    }
    if (valori.length === 1) return { reddito: valori[0], magro: valori[0], variabile, chiediMagro: variabile };
    if (variabile) return { variabile: true, chiediTipico: true };
    if (/^(?:0|zero|niente|nulla|nessun[ao]?|nothing|none)(?![\d.,])/.test(t) || /non ho entrat|non guadagno|disoccupat|senza (?:entrate|lavoro|stipendio)|unemployed|no income|i don'?t earn|i have no (?:income|job)|out of work|no job/.test(t)) return { zero: true };
    return null;
  }

  // Spese fisse: se l'utente elenca più voci («affitto 450, bollette 80») le somma
  function leggiSpese(testo) {
    const t = String(testo || '').toLowerCase().trim();
    const valori = leggiImporti(t);
    if (valori.length) return Math.round(valori.reduce((a, b) => a + b, 0) * 100) / 100;
    if (/^(?:niente|nulla|nessun[ao]?|zero|nothing|none)\b/.test(t)) return 0;
    return null;
  }

  // Rate già aperte: sì / no anche detto in altri modi («ne ho due», «zero», «non ne ho»)
  function leggiRispostaPiani(testo) {
    const t = String(testo || '').toLowerCase().trim().replace(/’/g, "'");
    if (/^(?:0|zero)\b|\bnon ne ho\b|\bi don'?t have any\b|\bnone\b/.test(t)) return false;
    const sn = leggiSiNo(t);
    if (sn !== null) return sn;
    if (/\bne ho\b|\bho\s+(?:gi[aà]\s+)?(?:delle|alcune|qualche|un paio|una|due|tre|quattro|\d+)\b|\bqualcuna\b|\balcune\b|\bun paio\b/.test(t)) return true;
    if (/\bi(?: already)? have\s+(?:some|a few|a couple|one|two|three|four|\d+)\b|\ba few\b|\bsome\b|\ba couple\b/.test(t)) return true;
    if (/\bnessun[ao]?\b|\bniente\b|\bnothing\b/.test(t)) return false;
    return null;
  }

  // Imprevisto: una cifra, «nessuno» (= 0) oppure «non so» (= valore tipico)
  function leggiImprevisto(testo) {
    const t = String(testo || '').toLowerCase().trim().replace(/’/g, "'");
    if (/non (?:lo )?so|\bboh\b|dipende|non saprei|scegli tu|decidi tu|don'?t know|do not know|not sure|no idea|dunno|depends|you choose|you decide|up to you/.test(t)) return 'tipico';
    const v = leggiImporto(t);
    if (v !== null) return v;
    if (/^(?:no|non|nessun|niente|zero|nulla|none|nothing|don'?t|skip|ignore)/.test(t)) return 0;
    return null;
  }

  // Natura della spesa dalle parole usate
  const NECESSARIE = /\b(medic|dentist|denti\b|visit|cure\b|curare|farmac|salute|ospedal|terapi|occhial|analisi|bollett|luce\b|gas\b|acqua\b|affitto|caldaia|riscaldament|condomin|frigo|lavatric|asilo|retta\b|mensa\b|alimentari|tasse universitarie|libri scolastici|doctor|teeth|pharmac|health|hospital|glasses|bills?\b|electricity|water bill|rent\b|boiler|heating|washing machine|nursery|school fees|tuition|groceries|textbooks?)/i;
  const RINVIABILI = /\b(smartphone|telefon|iphone|cellular|vestit|scarp|giubbott|giacc|borsa\b|borse\b|zaino|viagg|vacanz|weekend|concert|bigliett|console|playstation|xbox|cuffie|auricolar|tv\b|televisor|regal|orologi|smartwatch|profum|gioc|sneaker|tablet|computer|pc\b|portatil|bici|monopattin|abbigliament|moda\b|cena\b|ristorant|festival|phone|cloth|shoes|jacket|coat\b|bags?\b|backpack|trip\b|travel|holiday|vacation|tickets?\b|headphone|earbud|earphone|television|gifts?\b|watch|perfume|games?\b|laptop|bike|scooter|dinner|restaurant)/i;

  function inferisciNatura(testo) {
    const t = String(testo || '');
    if (NECESSARIE.test(t)) return 'necessaria';
    if (RINVIABILI.test(t)) return 'rinviabile';
    return null;
  }

  function entrateVariabili(testo) {
    return /(cambia|variabil|dipende|non fiss|a volte|irregolar|stagional|varies|vary|variable|depends|not fixed|sometimes|seasonal|changes|different every)/i.test(String(testo || ''));
  }

  function chiudiElenco(testo) {
    return /^(no\b|basta|finito|ho finito|fine|nessun|niente|stop|fatto|done|finished|i'?m done|that'?s (?:all|it)|that is all|no more|nothing else|none)/i.test(String(testo || '').trim().replace(/’/g, "'"));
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
  const a = (url, testo) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${testo}</a>`;

  // ---------- Testi della chat in italiano e in inglese ----------
  // Una voce è una stringa oppure una funzione che riceve i valori da inserire.
  const TESTI = {
    it: {
      scrive: 'L\'assistente sta scrivendo',
      esito: 'Esito',
      domanda: (n, tot) => `Domanda ${n} di ${tot}`,
      ciao: 'Ciao! Prima di confermare un acquisto a rate controlliamo insieme se il tuo mese lo regge. Sono <strong>8 domande</strong> e le risposte restano su questo dispositivo.',
      cosa: 'Cosa vorresti comprare?',
      chipsCosa: ['Smartphone', 'Vestiti', 'Un viaggio', 'Visita medica', 'Bolletta'],
      mostraEsempio: 'Mostrami un esempio',
      scegliPersona: 'Scegli una persona: carico i suoi numeri e ti faccio vedere cosa le direi.',
      usoMiei: 'Uso i miei numeri',
      entrateTra: (min, max) => `tra ${min} e ${max} al mese`,
      entrateFisse: v => `${v} al mese`,
      pianiAperti: (n, tot) => `ha già <strong>${n} ${n === 1 ? 'rata aperta' : 'rate aperte'}</strong> per ${tot} al mese`,
      nessunPiano: 'non ha altre rate aperte',
      riassuntoEsempio: (nome, entrate, fisse, piani, acq, importo, rate, nec) =>
        `${nome} guadagna ${entrate}, spende ${fisse} di spese fisse e ${piani}. Vuole «${acq}» da ${importo} in ${rate} rate${nec ? ', ed è una spesa necessaria' : ''}.`,
      daScanner: (nome, importo, rate, rata) => `Arrivi dallo scanner: «${nome}», <strong>${importo}</strong> in ${rate} rate, cioè ${rata} al mese. Vediamo se il tuo mese lo regge.`,
      prezzo: nome => `Quanto costa ${nome ? `«${nome}»` : ''} in tutto, cioè il prezzo pieno?`,
      chipScontrino: '230 € (lo scontrino medio)',
      rate: 'In quante rate te lo propongono al checkout?',
      chipRate: n => `${n} rate`,
      naturaNec: 'Mi sembra una <strong>spesa necessaria</strong> (salute, casa, bollette). È così?',
      naturaRinv: 'È una spesa che potresti <strong>rimandare</strong> di qualche settimana?',
      siNecessaria: 'Sì, è necessaria', noRimando: 'No, posso rimandarla',
      siAspetto: 'Sì, posso aspettare', noNecessaria: 'No, è necessaria',
      entrate: 'Quanto ti entra in un mese normale, al netto? Stipendio, borsa di studio, aiuti della famiglia…',
      cambiaOgniMese: 'Cambia ogni mese',
      magro: 'Va bene. E nel <strong>mese più magro</strong> quanto entra? Uso quel valore per stare prudenti.',
      fisse: 'Quanto spendi ogni mese per le <strong>spese fisse</strong>? Affitto, bollette, spesa, trasporti, abbonamenti.',
      piani: 'Hai già <strong>altre rate aperte</strong>, anche su app o finanziarie diverse? È proprio la somma che nessun negozio vede.',
      noNessuna: 'No, nessuna', siNeHo: 'Sì, ne ho',
      pianoPrima: 'Scrivimele una alla volta, ad esempio <em>«45 € per 3 mesi»</em> o <em>«3 rate da 60»</em>. Quando hai finito premi «Ho finito».',
      pianoAltre: 'Ne hai altre? Scrivile come prima, oppure premi «Ho finito».',
      hoFinito: 'Ho finito',
      mesiPiano: rata => `Per quanti mesi ancora paghi i ${rata}?`,
      chipMesi: n => (n === 6 ? '6 o più' : `${n} ${n === 1 ? 'mese' : 'mesi'}`),
      imprevisto: 'Ultima domanda: se nel mese più pesante arrivasse un <strong>imprevisto</strong> (dentista, multa, un guasto), quanto potrebbe costare?',
      nonConsiderarlo: 'Non considerarlo',
      ncCosa: 'Scrivimi cosa vorresti comprare, anche con il prezzo (per esempio <em>«cuffie da 230 €»</em>), oppure scegli uno dei pulsanti.',
      limite: max => `Questo controllo è pensato per acquisti fino a ${max}.`,
      ncEsempio: 'Scegli una delle persone qui sotto, oppure «Uso i miei numeri».',
      ncPrezzo: 'Non ho trovato un prezzo: scrivimi il numero, per esempio <em>230</em>.',
      ncPrezzoAlto: max => `Questo controllo è pensato per acquisti fino a ${max}: scrivimi un prezzo più basso.`,
      ncRate: 'Mi serve il numero di rate, per esempio <em>3</em>.',
      ncSiNo: 'Rispondimi con sì o no, oppure usa i pulsanti.',
      ncEntrate: 'Scrivimi quanto entra in un mese, per esempio <em>1100</em>. Se al momento non hai entrate scrivi <em>0</em>.',
      zeroEntrate: 'Capito, al momento non hai entrate: ogni rata andrebbe pagata con i risparmi. Ne tengo conto nell\'esito.',
      totEntrate: v => `Ok, in tutto <strong>${v}</strong> al mese.`,
      intervallo: (min, max) => `Ok: tra ${min} e ${max}. Per stare prudenti conto il mese più magro.`,
      ncTipiche: 'Mi serve quanto entra in un mese normale, per esempio <em>1200</em>.',
      sempreUguale: v => `Ok, conto ${v} tutti i mesi.`,
      ncMagro: 'Scrivimi quanto entra nel mese peggiore, per esempio <em>800</em> (anche <em>0</em>).',
      invertiti: (min, max) => `Ho invertito i due valori: tra ${min} e ${max}. Conto il mese più magro.`,
      meseVuoto: 'Con un mese senza entrate, in quel mese ogni rata andrebbe pagata con i risparmi: lo uso come riferimento prudente.',
      ncFisse: 'Scrivimi quanto spendi al mese, anche a occhio, per esempio <em>600</em>. Puoi anche elencare le voci: <em>«affitto 450, bollette 80»</em>.',
      sommaFisse: v => `In tutto fanno ${v}. `,
      restanoLiberi: v => `Ti restano <strong>${v}</strong> liberi al mese prima di qualunque rata.`,
      fisseSenzaEntrate: 'Senza entrate anche le spese fisse pesano sui risparmi: ne tengo conto nell\'esito.',
      fisseCopronoTutto: 'Attenzione: le spese fisse arrivano già a coprire tutte le entrate. Ne tengo conto nell\'esito.',
      ncPiani: 'Rispondimi sì o no: hai già altre rate aperte?',
      ncPianoDettaglio: 'Non ho trovato la rata. Prova così: <em>«45 € per 3 mesi»</em>, oppure premi «Ho finito».',
      ncMesi: 'Mi basta il numero di mesi, per esempio <em>3</em>.',
      ncImprevisto: 'Scrivimi una cifra, per esempio <em>200</em>, oppure «non considerarlo».',
      imprevistoTipico: 'Uso 200 €, quanto costa in media una visita dal dentista o un piccolo guasto.',
      rifaccioRate: (n, oltre) => `Rifaccio il conto con <strong>${n} ${n === 1 ? 'rata' : 'rate'}</strong>${oltre ? ' (il massimo che controllo)' : ''}.`,
      rifaccioPrezzo: v => `Rifaccio il conto con un prezzo di <strong>${v}</strong>.`,
      ncEsito: 'Posso rifare il conto se mi scrivi, per esempio, <em>«e in 6 rate?»</em> oppure <em>«e se costasse 150 €?»</em>. Per cambiare altro usa «Correggi l\'ultima risposta» o «Ricomincia».',
      unaSoluzione: (v, nota) => `Quindi paghi <strong>${v}</strong> in un'unica soluzione${nota}: va comunque sommato a tutto il resto del mese.`,
      primaRata: (v, n, nota) => `Quindi la prima rata è di <strong>${v}</strong> al mese per ${n} mesi${nota}: sembra poco, ma va sommata a tutto il resto.`,
      nota12: ' (considero 12 rate, il massimo che controllo)',
      tipico: 'Capito, entrate variabili. Quanto entra in un <strong>mese normale</strong>?',
      nomeRata: n => `Rata ${n}`,
      segnata: (v, mesi, oltre, tot) => `Segnata: <strong>${v}</strong> al mese per ${mesi} ${mesi === 1 ? 'mese' : 'mesi'}${oltre ? ' (guardo i prossimi 6)' : ''}. Finora le rate già aperte fanno <strong>${tot}</strong> al mese.`,
      riepilogo: (tot, n) => `In tutto paghi già <strong>${tot}</strong> al mese su ${n} ${n === 1 ? 'piano' : 'piani diversi'}.`,
      titoloVerde: 'Il tuo mese regge', titoloGiallo: 'Regge, ma a fatica',
      titoloRossoNec: 'Non regge: vediamo le tutele', titoloRosso: 'Il tuo mese non regge',
      piccoConEntrate: (mese, tot, pct) => `Mese più pesante: <strong>${mese}</strong>, con ${tot} di rate (${pct} delle entrate).`,
      piccoSenzaEntrate: (mese, tot) => `Mese più pesante: <strong>${mese}</strong>, con ${tot} di rate e nessuna entrata per pagarle.`,
      critMargine: v => `Rate dentro i soldi liberi: restano ${v}`,
      critSoglia: pct => `Rate sotto il 30% delle entrate (soglia di Banca d'Italia): ${pct}`,
      critSogliaZero: 'Rate sotto il 30% delle entrate: senza entrate la soglia è zero',
      critImprevisto: (imp, resto) => `Dopo un imprevisto da ${imp} restano ${resto}`,
      critNessunImprevisto: 'Nessun imprevisto considerato',
      comeDecido: 'Come decido l\'esito?',
      risparmio: n => `mettendo da parte il margine libero lo paghi in contanti in <strong>${n} ${n === 1 ? 'mese' : 'mesi'}</strong>`,
      sposta: (mese, v) => `spostando l'acquisto ${/^[aeiou]/i.test(mese) ? 'ad' : 'a'} <strong>${mese}</strong> il mese più pesante scende a ${v}`,
      senzaEntrateApertura: 'Senza entrate nel mese ogni rata va pagata con i risparmi: nessuna rata è sostenibile.',
      fisseApertura: 'Le spese fisse coprono già tutte le entrate: qui nessuna rata è sostenibile e il problema non è questo acquisto.',
      parlane: `Ti conviene parlarne con qualcuno, gratis: ${a(LINK.antiusura, 'Fondazioni antiusura')}, ${a(LINK.occ, 'Organismi di composizione della crisi')} e, per luce e gas, i ${a(LINK.bonus, 'bonus sociali')}.`,
      tutele: 'È una spesa necessaria: non ti dico di rinunciare. Prima di firmare però:<ol>' +
        '<li>chiedi un piano <strong>più lungo</strong> o una rata più bassa: dal 20 novembre 2026 il finanziatore deve valutare se puoi davvero pagarla e, se resti indietro, offrirti <strong>misure di tolleranza</strong> (art. 125-<em>decies</em> TUB);</li>' +
        `<li>se sei già in difficoltà hai diritto a una <strong>consulenza gratuita sul debito</strong> (art. 125-<em>terdecies</em> TUB): ${a(LINK.antiusura, 'Fondazioni antiusura')} o ${a(LINK.occ, 'OCC')};</li>` +
        `<li>per bollette e utenze controlla i ${a(LINK.bonus, 'bonus sociali ARERA')}.</li></ol>`,
      verde: idea => `Puoi permettertelo senza superare le soglie di attenzione.${idea ? ` Un'idea in più: ${idea}, senza aprire un altro impegno.` : ''}`,
      pausa48: 'una <strong>pausa di 48 ore</strong>: se tra due giorni lo vuoi ancora, ricontrolliamo',
      gialloApertura: (imp, sotto) => `Le rate ci stanno, ma basta un imprevisto da ${imp} per finire sotto di ${sotto}.`,
      soglia30: 'Le rate superano il 30% delle entrate: è la soglia oltre cui Banca d\'Italia considera una famiglia finanziariamente vulnerabile.',
      mancano: v => `Nel mese più pesante mancherebbero ${v}.`,
      propongo: 'Ti propongo:',
      grafico: 'Guarda il grafico dei 6 mesi',
      graficoMsg: mese => `Il grafico è nel pannello «Il tuo mese»: il mese più pesante, <strong>${mese}</strong>, è già selezionato. Passa sopra gli altri mesi per confrontarli.`,
      metiPausa: 'Metti in pausa 48 ore',
      pausaFatta: 'Fatto: l\'ho messo nel <strong>diario delle pause</strong>. Tra 48 ore segna lì com\'è andata.',
      linguaCambiata: 'Ho cambiato lingua: le risposte che mi hai già dato restano valide. Riprendiamo da qui.'
    },
    en: {
      scrive: 'The assistant is typing',
      esito: 'Result',
      domanda: (n, tot) => `Question ${n} of ${tot}`,
      ciao: 'Hi! Before you confirm a purchase in installments, let’s check together whether your month can take it. There are <strong>8 questions</strong> and your answers stay on this device.',
      cosa: 'What would you like to buy?',
      chipsCosa: ['Smartphone', 'Clothes', 'A trip', 'Doctor’s visit', 'Utility bill'],
      mostraEsempio: 'Show me an example',
      scegliPersona: 'Pick a person: I’ll load their numbers and show you what I would tell them.',
      usoMiei: 'Use my own numbers',
      entrateTra: (min, max) => `between ${min} and ${max} a month`,
      entrateFisse: v => `${v} a month`,
      pianiAperti: (n, tot) => `already has <strong>${n} ${n === 1 ? 'open installment plan' : 'open installment plans'}</strong> for ${tot} a month`,
      nessunPiano: 'has no other open installments',
      riassuntoEsempio: (nome, entrate, fisse, piani, acq, importo, rate, nec) =>
        `${nome} earns ${entrate}, spends ${fisse} on fixed costs and ${piani}. They want “${acq}” for ${importo} in ${rate} installments${nec ? ', and it is a necessary expense' : ''}.`,
      daScanner: (nome, importo, rate, rata) => `You come from the scanner: “${nome}”, <strong>${importo}</strong> in ${rate} installments, that is ${rata} a month. Let’s see whether your month can take it.`,
      prezzo: nome => `How much does ${nome ? `“${nome}”` : 'it'} cost in total, that is, the full price?`,
      chipScontrino: '€230 (the average basket)',
      rate: 'How many installments are you offered at checkout?',
      chipRate: n => `${n} installments`,
      naturaNec: 'This looks like a <strong>necessary expense</strong> (health, home, bills). Is that right?',
      naturaRinv: 'Is this something you could <strong>put off</strong> for a few weeks?',
      siNecessaria: 'Yes, it’s necessary', noRimando: 'No, I can put it off',
      siAspetto: 'Yes, I can wait', noNecessaria: 'No, it’s necessary',
      entrate: 'How much comes in during a normal month, after tax? Salary, grant, help from family…',
      cambiaOgniMese: 'It changes every month',
      magro: 'All right. And in your <strong>leanest month</strong>, how much comes in? I’ll use that figure to stay on the safe side.',
      fisse: 'How much do you spend each month on <strong>fixed costs</strong>? Rent, bills, groceries, transport, subscriptions.',
      piani: 'Do you already have <strong>other installment plans open</strong>, even on different apps or with other lenders? That total is exactly what no shop can see.',
      noNessuna: 'No, none', siNeHo: 'Yes, I do',
      pianoPrima: 'Type them one at a time, for example <em>“45 for 3 months”</em> or <em>“3 installments of 60”</em>. When you’re done, tap “I’m done”.',
      pianoAltre: 'Any others? Type them as before, or tap “I’m done”.',
      hoFinito: 'I’m done',
      mesiPiano: rata => `For how many more months will you pay the ${rata}?`,
      chipMesi: n => (n === 6 ? '6 or more' : `${n} ${n === 1 ? 'month' : 'months'}`),
      imprevisto: 'Last question: if an <strong>unexpected expense</strong> (dentist, a fine, a breakdown) hit your heaviest month, how much could it cost?',
      nonConsiderarlo: 'Leave it out',
      ncCosa: 'Tell me what you would like to buy, with the price if you know it (for example <em>“headphones for €230”</em>), or pick one of the buttons.',
      limite: max => `This check is meant for purchases up to ${max}.`,
      ncEsempio: 'Pick one of the people below, or “Use my own numbers”.',
      ncPrezzo: 'I couldn’t find a price: type the number, for example <em>230</em>.',
      ncPrezzoAlto: max => `This check is meant for purchases up to ${max}: type a lower price.`,
      ncRate: 'I need the number of installments, for example <em>3</em>.',
      ncSiNo: 'Answer yes or no, or use the buttons.',
      ncEntrate: 'Tell me how much comes in during a month, for example <em>1100</em>. If you have no income at the moment, type <em>0</em>.',
      zeroEntrate: 'Got it, you have no income at the moment: every installment would be paid from savings. I’ll take that into account in the result.',
      totEntrate: v => `OK, <strong>${v}</strong> a month in total.`,
      intervallo: (min, max) => `OK: between ${min} and ${max}. To stay on the safe side I’ll count the leanest month.`,
      ncTipiche: 'I need how much comes in during a normal month, for example <em>1200</em>.',
      sempreUguale: v => `OK, I’ll count ${v} every month.`,
      ncMagro: 'Tell me how much comes in during your worst month, for example <em>800</em> (or <em>0</em>).',
      invertiti: (min, max) => `I swapped the two figures: between ${min} and ${max}. I’ll count the leanest month.`,
      meseVuoto: 'With a month without income, every installment that month would be paid from savings: I’ll use it as a cautious reference.',
      ncFisse: 'Tell me how much you spend a month, even a rough figure, for example <em>600</em>. You can also list the items: <em>“rent 450, bills 80”</em>.',
      sommaFisse: v => `That makes ${v} in total. `,
      restanoLiberi: v => `You have <strong>${v}</strong> left each month before any installment.`,
      fisseSenzaEntrate: 'Without income, fixed costs also come out of your savings: I’ll take that into account in the result.',
      fisseCopronoTutto: 'Careful: your fixed costs already use up all your income. I’ll take that into account in the result.',
      ncPiani: 'Answer yes or no: do you already have other installment plans open?',
      ncPianoDettaglio: 'I couldn’t find the installment. Try like this: <em>“45 for 3 months”</em>, or tap “I’m done”.',
      ncMesi: 'Just the number of months, for example <em>3</em>.',
      ncImprevisto: 'Type an amount, for example <em>200</em>, or “leave it out”.',
      imprevistoTipico: 'I’ll use €200, about the average cost of a dentist visit or a small repair.',
      rifaccioRate: (n, oltre) => `Recalculating with <strong>${n} ${n === 1 ? 'installment' : 'installments'}</strong>${oltre ? ' (the most I check)' : ''}.`,
      rifaccioPrezzo: v => `Recalculating with a price of <strong>${v}</strong>.`,
      ncEsito: 'I can recalculate if you type, for example, <em>“what about 6 installments?”</em> or <em>“what if it cost €150?”</em>. To change anything else use “Fix my last answer” or “Start over”.',
      unaSoluzione: (v, nota) => `So you pay <strong>${v}</strong> in one go${nota}: it still adds up with everything else that month.`,
      primaRata: (v, n, nota) => `So the first installment is <strong>${v}</strong> a month for ${n} months${nota}: it looks small, but it adds up with everything else.`,
      nota12: ' (I’ll count 12 installments, the most I check)',
      tipico: 'Got it, variable income. How much comes in during a <strong>normal month</strong>?',
      nomeRata: n => `Plan ${n}`,
      segnata: (v, mesi, oltre, tot) => `Noted: <strong>${v}</strong> a month for ${mesi} ${mesi === 1 ? 'month' : 'months'}${oltre ? ' (I look at the next 6)' : ''}. So far your open installments add up to <strong>${tot}</strong> a month.`,
      riepilogo: (tot, n) => `In total you already pay <strong>${tot}</strong> a month across ${n} ${n === 1 ? 'plan' : 'different plans'}.`,
      titoloVerde: 'Your month holds up', titoloGiallo: 'It holds up, but only just',
      titoloRossoNec: 'It doesn’t hold up: let’s look at your rights', titoloRosso: 'Your month doesn’t hold up',
      piccoConEntrate: (mese, tot, pct) => `Heaviest month: <strong>${mese}</strong>, with ${tot} in installments (${pct} of income).`,
      piccoSenzaEntrate: (mese, tot) => `Heaviest month: <strong>${mese}</strong>, with ${tot} in installments and no income to pay them.`,
      critMargine: v => `Installments within your free money: ${v} left`,
      critSoglia: pct => `Installments below 30% of income (Bank of Italy threshold): ${pct}`,
      critSogliaZero: 'Installments below 30% of income: with no income the threshold is zero',
      critImprevisto: (imp, resto) => `After an unexpected ${imp} expense, ${resto} left`,
      critNessunImprevisto: 'No unexpected expense considered',
      comeDecido: 'How do I decide the result?',
      risparmio: n => `by setting aside your free money you could pay cash in <strong>${n} ${n === 1 ? 'month' : 'months'}</strong>`,
      sposta: (mese, v) => `by moving the purchase to <strong>${mese}</strong> the heaviest month drops to ${v}`,
      senzaEntrateApertura: 'With no income this month, every installment is paid from savings: no installment is sustainable.',
      fisseApertura: 'Your fixed costs already take all your income: no installment is sustainable here, and the problem is not this purchase.',
      parlane: `It is worth talking to someone, for free: ${a(LINK.antiusura, 'anti-usury foundations')}, ${a(LINK.occ, 'debt-crisis settlement bodies (OCC)')} and, for electricity and gas, the ${a(LINK.bonus, 'social bonuses')}.`,
      tutele: 'It is a necessary expense: I won’t tell you to give it up. Before signing, though:<ol>' +
        '<li>ask for a <strong>longer plan</strong> or a lower installment: from 20 November 2026 the lender must assess whether you can really afford it and, if you fall behind, offer you <strong>forbearance measures</strong> (art. 125-<em>decies</em> of the Italian Banking Act, TUB);</li>' +
        `<li>if you are already struggling, you are entitled to <strong>free debt advice</strong> (art. 125-<em>terdecies</em> TUB): ${a(LINK.antiusura, 'anti-usury foundations')} or ${a(LINK.occ, 'OCC')};</li>` +
        `<li>for bills and utilities, check the ${a(LINK.bonus, 'ARERA social bonuses')}.</li></ol>`,
      verde: idea => `You can afford it without crossing the warning thresholds.${idea ? ` One more idea: ${idea}, without taking on another commitment.` : ''}`,
      pausa48: 'a <strong>48-hour pause</strong>: if you still want it in two days, we check again',
      gialloApertura: (imp, sotto) => `The installments fit, but one unexpected ${imp} expense would leave you ${sotto} short.`,
      soglia30: 'The installments exceed 30% of your income: the threshold above which the Bank of Italy considers a household financially vulnerable.',
      mancano: v => `In the heaviest month you would be ${v} short.`,
      propongo: 'Here is what I suggest:',
      grafico: 'See the 6-month chart',
      graficoMsg: mese => `The chart is in the “Your month” panel: the heaviest month, <strong>${mese}</strong>, is already selected. Hover over the other months to compare them.`,
      metiPausa: 'Pause for 48 hours',
      pausaFatta: 'Done: I’ve added it to the <strong>pause diary</strong>. In 48 hours, note there how it went.',
      linguaCambiata: 'Language switched: the answers you already gave me still count. Let’s pick up from here.'
    }
  };

  const PASSI_TOTALI = 8;
  const IMPORTO_MAX = 20000;

  function monta(rootEl, opz) {
    if (!rootEl || typeof document === 'undefined') return null;
    const S = opz.S;
    const lingua = () => (opz.lingua ? opz.lingua() : 'it');
    const tx = (chiave, ...valori) => {
      const v = (TESTI[lingua()] || TESTI.it)[chiave];
      return typeof v === 'function' ? v(...valori) : v;
    };
    const nomiMesi = () => (typeof opz.mesi === 'function' ? opz.mesi() : opz.mesi) || ['Mese 1', 'Mese 2', 'Mese 3', 'Mese 4', 'Mese 5', 'Mese 6'];
    const esempi = () => (typeof opz.esempi === 'function' ? opz.esempi() : opz.esempi) || [];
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
        reddito: 0, redditoVariabile: false, redditoMagro: 0, speseFisse: 0, piani: [], imprevisto: 200, esempio: null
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
      if (passoEl) passoEl.textContent = v >= PASSI_TOTALI ? tx('esito') : tx('domanda', v + 1, PASSI_TOTALI);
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
      const typing = bolla(`<span class="as-typing" role="img" aria-label="${tx('scrive')}"><i></i><i></i><i></i></span>`, 'bot', 'as-msg-typing');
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
      dice([tx('ciao'), tx('cosa')], [
        ...tx('chipsCosa').map(testo => ({ testo })),
        ...(esempi().length ? [{ testo: tx('mostraEsempio'), primario: true, azione: chiediEsempio }] : [])
      ], 0);
    }

    // ---------- Casi d'esempio (gli stessi verificati con Wolfram nei test) ----------
    function chiediEsempio() {
      salvaIstantanea();
      bolla(esc(tx('mostraEsempio')), 'user');
      scegliEsempio();
    }

    function scegliEsempio() {
      passo = 'esempio';
      dice(tx('scegliPersona'), [
        ...esempi().map(e => ({ testo: e.etichetta, azione: () => caricaEsempio(e) })),
        { testo: tx('usoMiei'), azione: () => { storia.pop(); ricomincia(); } }
      ], 0);
    }

    function caricaEsempio(e, giaRegistrato) {
      if (!giaRegistrato) {
        salvaIstantanea();
        bolla(esc(e.etichetta), 'user');
      }
      d = Object.assign(nuovoStato(), JSON.parse(JSON.stringify(e.dati)), { esempio: e.nome });
      ['nome', 'acquisto', 'rate', 'natura', 'entrate', 'fisse', 'piani', 'imprevisto'].forEach(k => noti.add(k));
      const totPiani = d.piani.reduce((t, p) => t + S.toCents(p.rata), 0);
      const entrate = d.redditoVariabile ? tx('entrateTra', eur(d.redditoMagro), eur(d.reddito)) : tx('entrateFisse', eur(d.reddito));
      const piani = d.piani.length ? tx('pianiAperti', d.piani.length, S.formatEuro(totPiani)) : tx('nessunPiano');
      dice(tx('riassuntoEsempio', esc(e.nome), entrate, eur(d.speseFisse), piani, esc(d.acquistoNome), eur(d.acquistoImporto), d.acquistoRate, d.spesaNecessaria), null);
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
      dice(tx('daScanner', esc(acq.nome), eur(acq.importo), d.acquistoRate, S.formatEuro(rata)), null, 3);
      chiediNatura();
    }

    function chiediPrezzo() {
      passo = 'prezzo';
      dice(tx('prezzo', d.acquistoNome ? esc(d.acquistoNome) : ''), [
        ...chipsImporti([80, 150]), { testo: tx('chipScontrino'), valore: 230 }, ...chipsImporti([500])
      ], 1);
    }

    function chiediRate() {
      passo = 'rate';
      dice(tx('rate'), [3, 4, 6, 12].map(n => ({ testo: tx('chipRate', n), valore: n })), 2);
    }

    function chiediNatura() {
      passo = 'natura';
      const nec = d.naturaIpotesi === 'necessaria';
      const scelte = nec
        ? [{ testo: tx('siNecessaria'), valore: 'necessaria' }, { testo: tx('noRimando'), valore: 'rinviabile' }]
        : [{ testo: tx('siAspetto'), valore: 'rinviabile' }, { testo: tx('noNecessaria'), valore: 'necessaria' }];
      dice(tx(nec ? 'naturaNec' : 'naturaRinv'), scelte, 3);
    }

    // Pulsanti con importi tondi, scritti nel formato della lingua (800 € / €800)
    const chipsImporti = (valori) => valori.map(v => ({ testo: S.formatEuro(v * 100, { compact: true }).replace(/\u00A0/g, ' '), valore: v }));

    function chiediEntrate() {
      passo = 'entrate';
      dice(tx('entrate'), [...chipsImporti([800, 1100, 1400, 1800]), { testo: tx('cambiaOgniMese'), valore: 'cambia' }], 4);
    }

    function chiediMagro() {
      passo = 'magro';
      dice(tx('magro'), chipsImporti([600, 800, 1000]), 4);
    }

    function chiediFisse() {
      passo = 'fisse';
      dice(tx('fisse'), chipsImporti([400, 600, 800, 1000]), 5);
    }

    function chiediPiani() {
      passo = 'piani';
      dice(tx('piani'), [{ testo: tx('noNessuna'), valore: 'no' }, { testo: tx('siNeHo'), valore: 'si' }], 6);
    }

    function chiediPianoDettaglio(primaVolta) {
      passo = 'pianiDettaglio';
      dice(tx(primaVolta ? 'pianoPrima' : 'pianoAltre'), [{ testo: tx('hoFinito'), valore: 'finito', primario: true }], 6);
    }

    function chiediMesiPiano() {
      passo = 'mesiPiano';
      dice(tx('mesiPiano', eur(pianoInSospeso.rata)), [1, 2, 3, 6].map(n => ({ testo: tx('chipMesi', n), valore: n })), 6);
    }

    function chiediImprevisto() {
      passo = 'imprevisto';
      dice(tx('imprevisto'), [...chipsImporti([150, 200, 350]), { testo: tx('nonConsiderarlo'), valore: 0 }], 7);
    }

    // ---------- Gestione delle risposte ----------
    function nonCapito(msg) {
      storia.pop();
      dice(msg, ultimeChips);
    }

    function gestisci(testo) {
      const t = testo.toLowerCase().replace(/’/g, "'");
      switch (passo) {
        case 'cosa': {
          if (/esempi|example/.test(t) && esempi().length) { scegliEsempio(); return; }
          if (/^(?:ciao|salve|buongiorno|buonasera|hey|ehi|aiuto|help|come funziona|cosa (?:devo|posso) fare|non (?:lo )?so|boh|hi|hello|how does (?:it|this) work|what (?:do|should|can) i do|i don'?t know|dunno)\b|^\?+$/.test(t)) {
            nonCapito(tx('ncCosa'));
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
          if (acq.importo !== null && acq.importo > IMPORTO_MAX) dice(tx('limite', eur(IMPORTO_MAX)), null);
          chiediPrezzo();
          return;
        }
        case 'esempio': {
          const e = esempi().find(x => t.includes(x.nome.toLowerCase()));
          if (e) { caricaEsempio(e, true); return; }
          if (/mie|miei|ricominc|\bno\b|my own|mine|own numbers|start over|restart/.test(t)) { ricomincia(); return; }
          nonCapito(tx('ncEsempio'));
          return;
        }
        case 'prezzo': {
          const acq = leggiAcquisto(testo);
          const v = acq.importo;
          if (v === null || v < 5) { nonCapito(tx('ncPrezzo')); return; }
          if (v > IMPORTO_MAX) { nonCapito(tx('ncPrezzoAlto', eur(IMPORTO_MAX))); return; }
          d.acquistoImporto = v;
          noti.add('acquisto');
          if (acq.rate) { confermaRate(acq.rate); return; }
          chiediRate();
          return;
        }
        case 'rate': {
          const grezzo = leggiNumeroRate(t);
          if (!grezzo || grezzo < 1) { nonCapito(tx('ncRate')); return; }
          confermaRate(grezzo);
          return;
        }
        case 'natura': {
          const nec = leggiNatura(testo, d.naturaIpotesi);
          if (nec === null) { nonCapito(tx('ncSiNo')); return; }
          d.spesaNecessaria = nec;
          noti.add('natura');
          chiediEntrate();
          return;
        }
        case 'entrate': {
          if (testo === 'cambia') { d.redditoVariabile = true; chiediTipico(); return; }
          const e = leggiEntrate(testo);
          if (!e) { nonCapito(tx('ncEntrate')); return; }
          if (e.zero) {
            d.reddito = 0; d.redditoMagro = 0; d.redditoVariabile = false;
            noti.add('entrate');
            dice(tx('zeroEntrate'), null);
            chiediFisse();
            return;
          }
          if (e.chiediTipico) { d.redditoVariabile = true; chiediTipico(); return; }
          d.reddito = e.reddito; d.redditoMagro = e.magro; d.redditoVariabile = e.variabile;
          noti.add('entrate');
          if (e.chiediMagro) { chiediMagro(); return; }
          if (e.somma) dice(tx('totEntrate', eur(e.reddito)), null);
          else if (e.variabile) dice(tx('intervallo', eur(e.magro), eur(e.reddito)), null);
          chiediFisse();
          return;
        }
        case 'entrateTipiche': {
          const v = leggiImporto(testo);
          if (v === null || v < 50) { nonCapito(tx('ncTipiche')); return; }
          d.reddito = v; d.redditoMagro = v; d.redditoVariabile = true;
          noti.add('entrate');
          chiediMagro();
          return;
        }
        case 'magro': {
          const v = leggiImporto(testo);
          if (v === null && /uguale|stess|sempre|non cambia|same|always|doesn'?t change|does not change|constant/.test(t)) {
            d.redditoMagro = d.reddito; d.redditoVariabile = false;
            dice(tx('sempreUguale', eur(d.reddito)), null);
            chiediFisse();
            return;
          }
          const zero = v === null && /^(?:0|zero|niente|nulla|nessun|nothing|none)/.test(t);
          if (v === null && !zero) { nonCapito(tx('ncMagro')); return; }
          const magro = zero ? 0 : v;
          if (magro > d.reddito) {
            d.redditoMagro = d.reddito; d.reddito = magro;
            dice(tx('invertiti', eur(d.redditoMagro), eur(d.reddito)), null);
          } else {
            d.redditoMagro = magro;
            if (magro === 0) dice(tx('meseVuoto'), null);
          }
          chiediFisse();
          return;
        }
        case 'fisse': {
          const v = leggiSpese(testo);
          if (v === null) { nonCapito(tx('ncFisse')); return; }
          d.speseFisse = v;
          noti.add('fisse');
          const base = baseEntrate();
          const libero = base - v;
          const somma = leggiImporti(testo).length > 1 ? tx('sommaFisse', eur(v)) : '';
          const commento = libero > 0
            ? somma + tx('restanoLiberi', eur(libero))
            : somma + tx(base === 0 ? 'fisseSenzaEntrate' : 'fisseCopronoTutto');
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
            if (piano && piano.rata >= 5 && /€|euro|rata|da\s+\d|installment|payment|of\s+\d/.test(t)) { pianoInSospeso = { rata: piano.rata }; chiediMesiPiano(); return; }
            chiediPianoDettaglio(true);
            return;
          }
          nonCapito(tx('ncPiani'));
          return;
        }
        case 'pianiDettaglio': {
          if (testo === 'finito' || chiudiElenco(testo)) { riepilogoPiani(); return; }
          const piano = leggiPiano(testo);
          if (!piano || !piano.rata || piano.rata < 1) { nonCapito(tx('ncPianoDettaglio')); return; }
          if (!piano.mesi) { pianoInSospeso = { rata: piano.rata }; chiediMesiPiano(); return; }
          aggiungiPiano(piano);
          return;
        }
        case 'mesiPiano': {
          let n = leggiIntero(t);
          if (!n && /pi[uù]|oltre|tanti|molti|anni|sempre|more|over|many|years|forever/.test(t)) n = 6;
          if (!n || n < 1) { nonCapito(tx('ncMesi')); return; }
          const rata = pianoInSospeso ? pianoInSospeso.rata : 0;
          pianoInSospeso = null;
          aggiungiPiano({ rata, mesi: n });
          return;
        }
        case 'imprevisto': {
          const v = leggiImprevisto(testo);
          if (v === null) { nonCapito(tx('ncImprevisto')); return; }
          if (v === 'tipico') {
            d.imprevisto = 200;
            dice(tx('imprevistoTipico'), null);
          } else {
            d.imprevisto = Math.min(v, IMPORTO_MAX);
          }
          noti.add('imprevisto');
          mostraEsito();
          return;
        }
        case 'esito': {
          // «E se…?» / «What if…?»: rifà il conto cambiando le rate o il prezzo
          const nuoveRate = /rat|install|payment/.test(t) ? leggiIntero(t) : null;
          const nuovoPrezzo = !nuoveRate && /cost|prezz|€|euro|spend|pag|price|pay/.test(t) ? leggiImporto(t) : null;
          if (nuoveRate && nuoveRate >= 1) {
            d.acquistoRate = Math.min(12, nuoveRate);
            dice(tx('rifaccioRate', d.acquistoRate, nuoveRate > 12), null);
            mostraEsito();
            return;
          }
          if (nuovoPrezzo !== null && nuovoPrezzo >= 5 && nuovoPrezzo <= IMPORTO_MAX) {
            d.acquistoImporto = nuovoPrezzo;
            dice(tx('rifaccioPrezzo', eur(nuovoPrezzo)), null);
            mostraEsito();
            return;
          }
          dice(tx('ncEsito'), azioniFinali(S.valuta(datiMotore())));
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
      const nota = grezzo > 12 ? tx('nota12') : '';
      const rata = S.splitCents(S.toCents(d.acquistoImporto), n)[0];
      dice(n === 1 ? tx('unaSoluzione', eur(d.acquistoImporto), nota) : tx('primaRata', S.formatEuro(rata), n, nota), null);
      chiediNatura();
    }

    function chiediTipico() {
      passo = 'entrateTipiche';
      dice(tx('tipico'), chipsImporti([900, 1200, 1500]), 4);
    }

    function baseEntrate() {
      return d.redditoVariabile ? Math.min(d.reddito, d.redditoMagro) : d.reddito;
    }

    function aggiungiPiano(piano) {
      if (d.piani.length >= 8) { riepilogoPiani(); return; }
      const mesi = Math.max(1, Math.min(6, piano.mesi));
      d.piani.push({ nome: tx('nomeRata', d.piani.length + 1), rata: piano.rata, mesiResidui: mesi });
      noti.add('piani');
      const totale = d.piani.reduce((s, p) => s + S.toCents(p.rata), 0);
      dice(tx('segnata', eur(piano.rata), mesi, piano.mesi > 6, S.formatEuro(totale)), null);
      chiediPianoDettaglio(false);
    }

    function riepilogoPiani() {
      noti.add('piani');
      if (!d.piani.length) { chiediImprevisto(); return; }
      const totale = d.piani.reduce((s, p) => s + S.toCents(p.rata), 0);
      dice(tx('riepilogo', S.formatEuro(totale), d.piani.length), null);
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
      const res = S.valuta(datiMotore());
      const mese = nomiMesi()[res.picco.indice - 1];
      const titoli = {
        verde: tx('titoloVerde'),
        giallo: tx('titoloGiallo'),
        rosso: tx(res.spesaNecessaria ? 'titoloRossoNec' : 'titoloRosso')
      };
      const crit = (ok, testo) => `<li class="${ok ? 'ok' : 'no'}"><span aria-hidden="true">${ok ? '✓' : '✕'}</span>${testo}</li>`;
      const scheda = `
        <div class="as-esito as-esito-${res.verdetto}">
          <p class="as-esito-titolo">${titoli[res.verdetto]}</p>
          <p class="as-esito-sub">${res.redditoBaseC > 0
            ? tx('piccoConEntrate', mese, S.formatEuro(res.picco.totaleC), S.formatPct(res.picco.dtiPct))
            : tx('piccoSenzaEntrate', mese, S.formatEuro(res.picco.totaleC))}</p>
          <ul>
            ${crit(res.criteri.passaMargine, tx('critMargine', S.formatEuro(res.picco.margineC, { plus: true })))}
            ${crit(res.criteri.passaSoglia30, res.redditoBaseC > 0 ? tx('critSoglia', S.formatPct(res.picco.dtiPct)) : tx('critSogliaZero'))}
            ${crit(res.criteri.passaImprevisto, res.imprevistoC > 0 ? tx('critImprevisto', S.formatEuro(res.imprevistoC), S.formatEuro(res.picco.dopoImprevistoC, { plus: true })) : tx('critNessunImprevisto'))}
          </ul>
          <a class="as-esito-come" href="#metodo">${tx('comeDecido')}</a>
        </div>`;
      dice([{ html: scheda, classe: 'as-msg-larga' }, consiglio(res)], azioniFinali(res), PASSI_TOTALI);
    }

    function consiglio(res) {
      const mesiR = res.mesiRisparmio;
      const risparmio = mesiR && mesiR !== Infinity ? tx('risparmio', mesiR) : null;
      const sposta = res.meseConsigliato
        ? tx('sposta', nomiMesi()[res.meseConsigliato.meseIndice - 1], S.formatEuro(res.meseConsigliato.piccoRidottoC))
        : null;

      if (res.liberoC <= 0) {
        return `${tx(res.redditoBaseC === 0 ? 'senzaEntrateApertura' : 'fisseApertura')} ${tx('parlane')}`;
      }
      if (res.spesaNecessaria && res.verdetto !== 'verde') return tx('tutele');
      if (res.verdetto === 'verde') return tx('verde', risparmio);
      const opzioni = [tx('pausa48')];
      if (sposta) opzioni.push(sposta);
      if (risparmio) opzioni.push(risparmio);
      const apertura = res.verdetto === 'giallo'
        ? tx('gialloApertura', S.formatEuro(res.imprevistoC), S.formatEuro(Math.abs(res.picco.dopoImprevistoC)))
        : (res.criteri.passaMargine ? tx('soglia30') : tx('mancano', S.formatEuro(Math.abs(res.picco.margineC))));
      return `${apertura} ${tx('propongo')}<ol>${opzioni.map(o => `<li>${o}</li>`).join('')}</ol>`;
    }

    let pausaSalvata = false;
    function azioniFinali(res) {
      const az = [{
        testo: tx('grafico'), primario: true,
        azione: () => {
          if (opz.onApplica) opz.onApplica(datiMotore());
          bolla(tx('graficoMsg', nomiMesi()[res.picco.indice - 1]), 'bot');
        }
      }];
      if (!res.spesaNecessaria && res.verdetto !== 'verde' && res.liberoC > 0) {
        const etichetta = tx('metiPausa');
        az.push({
          testo: etichetta,
          azione: () => {
            if (pausaSalvata) return;
            pausaSalvata = true;
            if (opz.onPausa) opz.onPausa(datiMotore(), res);
            chips(ultimeChips.filter(c => c.testo !== etichetta));
            bolla(tx('pausaFatta'), 'bot');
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

    // Cambio lingua a conversazione iniziata: le risposte restano, la chat riparte
    // dalla domanda in corso, scritta nella nuova lingua.
    function cambiaLingua() {
      const domande = {
        esempio: scegliEsempio, prezzo: chiediPrezzo, rate: chiediRate, natura: chiediNatura,
        entrate: chiediEntrate, entrateTipiche: chiediTipico, magro: chiediMagro, fisse: chiediFisse,
        piani: chiediPiani, pianiDettaglio: () => chiediPianoDettaglio(false), mesiPiano: chiediMesiPiano,
        imprevisto: chiediImprevisto, esito: mostraEsito
      };
      if (passo === 'cosa' || !domande[passo]) { ricomincia(); return; }
      svuotaCoda();
      logEl.innerHTML = '';
      storia = [];
      if (undoEl) undoEl.hidden = true;
      const es = d.esempio && esempi().find(x => x.nome === d.esempio);
      if (es && passo === 'esito') {
        caricaEsempio(es, true); // ricarica il caso con i nomi nella nuova lingua
      } else {
        dice(tx('linguaCambiata'), null);
        domande[passo]();
      }
      notifica();
    }

    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      rispondi(inputEl.value);
    });
    undoEl?.addEventListener('click', correggi);
    resetEl?.addEventListener('click', ricomincia);

    ricomincia();
    return { ricomincia, avviaConAcquisto, cambiaLingua };
  }

  return { parser, monta, TESTI, ...parser };
}));
