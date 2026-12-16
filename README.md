# Tutto subito, poi vediamo

Web app gratuita, con codice pubblico, che, prima di confermare un acquisto a rate *Buy Now Pay Later* (BNPL), rimette **tutte le rate aperte sullo stesso mese** e dice se il mese regge. È **in italiano e in inglese** (pulsanti IT/EN in alto, accanto al menu) e funziona **100% in locale**: nessun login, nessun accesso al conto, nessun dato inviato (la `Content-Security-Policy` della pagina blocca ogni connessione esterna con `connect-src 'none'`).

## Le quattro sezioni

1. **Inizio (`#inizio`).** Titolo, spiegazione in due righe e i pulsanti verso assistente e scanner (i dati sul fenomeno, con le fonti, stanno nel report).
2. **Assistente del mese (`#assistente`).** A sinistra una conversazione guidata di 8 domande: cosa compri, prezzo, rate, se la spesa è rinviabile, entrate, spese fisse, rate già aperte, imprevisto. Capisce risposte scritte in italiano o in inglese («1.200 €», «45 € per 3 mesi», «3 rate da 60», «cambia ogni mese»; «€1,200», «€45 for 3 months», «it varies») oppure i pulsanti di risposta rapida, e permette di correggere l'ultima risposta. A destra il pannello **«Il tuo mese»** si costruisce a ogni risposta con due grafici:
   - *Dove vanno le entrate*: una barra divisa tra spese fisse, rate già aperte, nuova rata e soldi che restano nel mese più pesante, con il segno delle entrate quando le uscite le superano;
   - *Le rate nei prossimi sei mesi*: colonne impilate con la linea dei soldi liberi, la soglia del 30% delle entrate (Banca d'Italia) e l'imprevisto tratteggiato; si sceglie un mese con mouse, tocco o frecce della tastiera, e c'è la tabella con tutti i numeri.

   Alla fine l'assistente dà l'esito con i tre criteri e un consiglio concreto: pausa di 48 ore (salvata nel **diario delle pause**, con gli indicatori d'impatto), mese migliore per comprare, mesi per pagarlo in contanti; per le spese necessarie, le tutele della Direttiva UE 2023/2225 (CCD2) e i contatti di aiuto gratuito. Quattro **casi d'esempio** (gli stessi dei test) si caricano con un clic da «Mostrami un esempio».
   Sotto l'assistente, il riquadro **«Come decide l'esito»** spiega i tre criteri, le soglie e la loro fonte; dall'esito ci si arriva con «Come decido l'esito?».
   *Non usa modelli di IA generativa:* le domande seguono regole fisse e il verdetto lo calcola il motore `calcolo.js`, quindi ogni esito è riproducibile e spiegabile.
3. **Scanner del checkout (`#checkout`).** Analizza la pagina di pagamento (`js/scanner.js`): **matita rossa** per le pratiche vietate dal D.Lgs. 212/2025 (recepimento della CCD2), **matita blu** per i *dark pattern*. Tre checkout d'esempio: *Moda online*, *Tech & elettronica*, *Checkout a norma*. Con un clic l'acquisto passa all'assistente.
4. **Quando questa app non basta (`#limiti`).** I quattro casi in cui lo strumento non è sufficiente (chi rateizza per bisogno, chi è già sovraindebitato, chi ha entrate irregolari, chi compra d'impulso o usa poco lo smartphone), con il motivo e i servizi gratuiti a cui rivolgersi.

## File

| File | Contenuto |
|------|-----------|
| `index.html` | la pagina |
| `css/stile.css` | stile |
| `js/lingua.js` | cambio lingua IT/EN: dizionario inglese dei testi della pagina (l'italiano resta nell'HTML) |
| `js/calcolo.js` | motore di calcolo (importi in centesimi interi, verdetto verde/giallo/rosso) |
| `js/assistente.js` | assistente: lettura delle risposte + conversazione |
| `js/scanner.js` | scanner del checkout |
| `js/app.js` | interfaccia: grafici del pannello «Il tuo mese», diario delle pause, scanner |
| `icona.svg`, `icona-180.png` | icona dell'app |

## Come aprirlo e provarlo

- Doppio clic su `index.html`: funziona anche offline.
- Test del motore (risultati verificati con Wolfram): `node tests/calcolo.test.js`.
- Test della lettura delle risposte dell'assistente, in italiano e in inglese: `node tests/assistente.test.js`.
- Test delle conversazioni complete: `node tests/conversazioni.test.js` (circa 3 minuti, aspetta i tempi di risposta della chat).
- I soli dati salvati sono il diario delle pause e la lingua scelta, nel `localStorage` del browser di chi usa l'app.
- Cambiando lingua a metà conversazione l'assistente tiene le risposte date e ripete la domanda in corso nella nuova lingua; grafici, scanner e diario si ridisegnano subito.
