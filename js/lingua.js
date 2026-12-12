/* TUTTO SUBITO, POI VEDIAMO — Lingua dell'interfaccia (italiano / inglese)
   - I testi italiani stanno nell'HTML: sono l'originale e non vengono duplicati qui.
   - Ogni elemento da tradurre ha data-i18n="chiave" (contenuto) e/o
     data-i18n-attr="attributo:chiave;attributo:chiave" (aria-label, placeholder, title).
   - Qui c'è solo la versione inglese. Tornando all'italiano si rimette il testo originale.
   - La scelta resta nel browser (localStorage), come gli altri dati dell'app. */
(function (root) {
  'use strict';

  const CHIAVE = 'tutto_subito_lingua_v1';
  const LINGUE = ['it', 'en'];

  let lingua = 'it';
  try {
    const salvata = root.localStorage && root.localStorage.getItem(CHIAVE);
    if (LINGUE.includes(salvata)) lingua = salvata;
  } catch (_) { /* senza localStorage resta l'italiano */ }

  const ascoltatori = [];
  const originali = new WeakMap(); // elemento -> { html, attr: {nome: valore} } in italiano

  // ---------- Testi inglesi della pagina ----------
  const EN = {
    doc_titolo: 'Tutto subito, poi vediamo — The real weight of small installments on your month',
    doc_desc: 'Tutto subito, poi vediamo: an assistant and a checkout scanner that show the real weight of Buy Now Pay Later installments on your month, before you click. Everything runs locally.',
    skip: 'Skip to the monthly assistant',
    nav_aria: 'Page sections',
    nav_inizio: 'Home',
    nav_assistente: 'Assistant',
    nav_checkout: 'Checkout scanner',
    lingua_aria: 'Lingua · Language',

    h1: 'Everything now in 3 clicks.<br>But can your month <span class="hl-verde">really take it?</span>',
    lead: '“Interest-free” installments split the price, but no shop sees how much you are already paying on other apps. Before you confirm an order, the assistant puts all your installments on the same month and tells you whether it holds up.',
    btn_assistente: 'Ask the assistant',
    btn_scanner: 'Try the checkout scanner',
    garanzie: 'No login and no bank access: your answers never leave your device.',
    impact_aria: 'Why it pays to stop for a moment: four figures',
    imp1_tag: 'Italian market',
    imp1_big: '~€10 bn',
    imp1_desc: '<strong>×10 in four years</strong> (from ~€1 bn in 2021 to 2025): used by about <strong>1 Italian household in 3</strong> (30% in 2024).',
    imp2_tag: 'Young people exposed',
    imp2_desc: 'of <strong>18–24-year-olds</strong> have already used BNPL (2024); among <strong>25–34-year-olds</strong> in the EU, <strong>21%</strong> are behind on payments.',
    imp3_tag: 'Households at risk',
    imp3_big: '~900,000',
    imp3_desc: 'Households that make ends meet <strong>with great difficulty</strong> and are more than <strong>90 days</strong> late on debts, rent or bills.',
    imp4_tag: 'Zero friction',
    imp4_desc: 'activated BNPL <strong>without realising it</strong> (UK survey); in <strong>90%</strong> of contracts the late-payment penalties were unclear.',

    as_h2: 'Ask the assistant whether your month holds up',
    as_p: 'Eight questions, one at a time. As you answer, your month takes shape next to the chat: fixed costs, the installments you already have and the new one, over the next six months.',
    as_chat_aria: 'Monthly assistant',
    as_nome: 'Monthly assistant',
    as_sub: 'Runs locally: nothing leaves your device',
    as_log_aria: 'Conversation with the assistant',
    as_chips_aria: 'Quick replies',
    as_label: 'Your answer',
    as_placeholder: 'Type your answer…',
    as_invia_aria: 'Send your answer',
    as_undo: 'Fix my last answer',
    as_reset: 'Start over',
    mese_h3: 'Your month',
    mv_dic: 'Dec', mv_gen: 'Jan', mv_mag: 'May',
    mese_vuoto: 'Answer the first question: your month builds up here, answer after answer. Don’t have the numbers at hand? Tap “Show me an example”.',
    sei_titolo: 'Installments over the next six months',
    sei_sub: 'Hover over a month, or tap it, to see the details',
    chart_aria: 'Monthly installments over the next six months: choose a month with the arrow keys',
    tab_summary: 'Show the numbers month by month',
    tab_caption: 'Installments and margin month by month',
    th_mese: 'Month', th_attive: 'Existing installments', th_nuova: 'New installment', th_totale: 'Total', th_pct: '% of income', th_margine: 'Margin',
    metodo_summary: 'How the result is decided',
    metodo_corpo: '<p>The assistant looks at the next six months and takes the <strong>heaviest month</strong>, the one with the most installments to pay. There it runs three checks:</p>' +
      '<ol class="metodo-criteri">' +
      '<li><strong>The installments fit in your free money.</strong> Free money = income minus fixed costs. If your income changes from month to month, the leanest month counts.</li>' +
      '<li><strong>The installments stay below 30% of your income.</strong> Above this threshold the Bank of Italy considers a household financially vulnerable (<a href="https://civic-consulting.de/reports/Overindebtedness-part_1.pdf" target="_blank" rel="noopener noreferrer">Civic Consulting for the European Commission, 2013</a>).</li>' +
      '<li><strong>The month survives an unexpected expense.</strong> After the installments there must be enough left for a surprise cost: you choose the amount.</li>' +
      '</ol>' +
      '<ul class="metodo-esiti">' +
      '<li><span class="me-dot me-verde" aria-hidden="true"></span><span><strong>Your month holds up</strong>: all three checks passed.</span></li>' +
      '<li><span class="me-dot me-giallo" aria-hidden="true"></span><span><strong>It holds up, but only just</strong>: installments within your free money and below 30%, but the unexpected expense pushes the month below zero.</span></li>' +
      '<li><span class="me-dot me-rosso" aria-hidden="true"></span><span><strong>It does not hold up</strong>: the installments exceed your free money or 30% of your income. If the expense is necessary, the assistant points you to your rights instead of telling you to give up.</span></li>' +
      '</ul>' +
      '<p class="metodo-nota">No generative artificial intelligence: the questions follow fixed rules, and the sums are exact to the cent and checked by automated tests. With the same data, the result is always the same.</p>',

    cc_h2: 'Spot checkout tricks before you click',
    cc_p: 'From 20 November 2026 the EU Consumer Credit Directive (CCD2) extends credit protections to interest-free BNPL and to amounts under €200. Pick one of the three sample shops and switch on the Scanner: the <strong>red pencil</strong> circles what the law forbids, the <strong>blue pencil</strong> flags psychological tricks.',
    shop_aria: 'Sample checkouts to scan',
    tab_moda: '1. Online fashion (5 issues)',
    tab_tech: '2. Tech &amp; electronics (4 issues)',
    tab_norma: '3. CCD2-compliant checkout (0 issues)',
    scan_ext_title: 'Switch the Scanner on or off',
    scan_ext: 'Scanner',
    panel_aria: 'Checkout Scanner results',

    // Negozi d'esempio (dentro i <template>: tradotti a ogni montaggio)
    moda_passi: 'Cart › Shipping › <b>Payment</b>',
    moda_urgenza: '⚡ Flash sale: the discount ends in <b class="bn-timer">04:59</b>',
    moda_nome: 'Padded winter jacket',
    moda_meta: 'Size M · Delivery tomorrow',
    moda_prezzo: '<s>€219.00</s><span class="bn-totale">€179.90</span>',
    moda_testa: 'Pay in 3 installments with <b>PoiPaghi</b>',
    moda_rata: 'Only €59.97 today!',
    moda_zero: '0% interest, zero fees',
    moda_scelta: 'Yes, I want to pay in 3 installments (recommended)',
    moda_clausola: 'By continuing you accept the terms of service. Late payments may incur default penalties and reminder fees of up to 25%.',
    moda_paga: 'Pay €59.97 now',
    moda_sicuro: 'Instant approval in 1 click · No documents',
    tech_passi: 'Average BNPL basket in Italy · <b>Checkout</b>',
    tech_nome: 'Studio Noise-Cancelling Headphones',
    tech_meta: '24-month warranty · In stock',
    tech_prezzo: '<span class="bn-totale">€230.00</span>',
    tech_testa: 'Split your payment with <b>Subito3</b>',
    tech_rata: '€76.67 per month',
    tech_zero: 'Zero fees · No worries',
    tech_scelta: 'Turn on automatic payment in 3 installments on your card',
    tech_clausola: 'By confirming the order you sign up to the payment plan. If a charge fails, late fees and default penalties apply as set out in the information sheet.',
    tech_paga: 'Confirm €76.67 today',
    tech_sicuro: 'No waiting · Automatic charge every 30 days',
    norma_passi: 'Compliant with Legislative Decree 212/2025 (CCD2)',
    norma_avviso: 'Attention! Borrowing money costs money.',
    norma_legend: 'You choose how to pay',
    norma_subito: 'Pay it all now: <b>€179.90</b>',
    norma_rate: 'In 3 installments of €59.97 (total €179.90, 0% nominal rate, 0% APR — subject to a creditworthiness assessment)',
    norma_chiaro: 'SECCI form provided before signing · 14-day right of withdrawal · Late-payment penalties limited to actual costs · Right to human review of automated decisions.',
    norma_paga: 'Select a payment method first',

    li_h2: 'When this app is not enough',
    li_p: 'It is for people about to choose an installment plan who can still decide. In these four cases the problem lies elsewhere, and free help exists.',
    li_chi: 'Who',
    li_perche: 'Why the app is not enough',
    li_dove: 'Where to turn',
    li_1: '<h3>People who pay in installments out of need</h3>' +
      '<p><span class="limite-etich">Why the app is not enough</span>Groceries, bills, medical care: what is missing here is income, and no calculation can create it.</p>' +
      '<p><span class="limite-etich">Where to turn</span>The <a href="https://www.arera.it/consumatori/bonus-sociale/bonus-sociale-per-disagio-economico/quali-sono-i-requisiti" target="_blank" rel="noopener noreferrer">social bonuses for electricity, gas and water</a> (ARERA, the Italian energy regulator); for a necessary expense, the protections the assistant points you to.</p>',
    li_2: '<h3>People already in too much debt or who have lost their job</h3>' +
      '<p><span class="limite-etich">Why the app is not enough</span>The problem is not the next purchase but the debts already open, often caused by outside events such as losing a job.</p>' +
      '<p><span class="limite-etich">Where to turn</span>The lender, for forbearance measures (art. 125-<em>decies</em> of the Italian Banking Act, TUB); for free advice, the <a href="https://www.dt.mef.gov.it/it/attivita_istituzionali/sistema_bancario_finanziario/anti_usura/fondi_usura/" target="_blank" rel="noopener noreferrer">anti-usury foundations</a> and the <a href="https://giustizia.it/giustizia/page/it/organismi_composizione_crisi_da_sovraindebitamento" target="_blank" rel="noopener noreferrer">debt-crisis settlement bodies (OCC)</a>.</p>',
    li_3: '<h3>People with irregular income</h3>' +
      '<p><span class="limite-etich">Why the app is not enough</span>Six months of income cannot be predicted: the app uses the leanest month, but it is still an estimate.</p>' +
      '<p><span class="limite-etich">Where to turn</span>Before taking on new installments, build a savings cushion: practical guides on <a href="https://www.quellocheconta.gov.it/" target="_blank" rel="noopener noreferrer">Quello che conta</a>, the Italian public portal for financial education.</p>',
    li_4: '<h3>People who buy on impulse or rarely use a smartphone</h3>' +
      '<p><span class="limite-etich">Why the app is not enough</span>If the app is not opened before the click, it cannot help: it is a voluntary tool.</p>' +
      '<p><span class="limite-etich">Where to turn</span>A trusted person, or the help desk of a consumer association, before signing an installment plan.</p>',

    footer: '<strong>Tutto subito, poi vediamo</strong> · a free tool to check installments before you click' +
      '<span class="footer-sub">Works offline too · no data leaves your device · <a href="https://github.com/f55bmh8fzc-afk/SUMI-Application-for-BNPL" target="_blank" rel="noopener noreferrer">public code</a> · not financial advice</span>',
    reset_dati: 'Clear local data'
  };

  // ---------- Applicazione alla pagina ----------
  function ricorda(el) {
    if (originali.has(el)) return originali.get(el);
    const voce = { html: el.innerHTML, attr: {} };
    (el.getAttribute('data-i18n-attr') || '').split(';').filter(Boolean).forEach(coppia => {
      const nome = coppia.split(':')[0].trim();
      voce.attr[nome] = el.getAttribute(nome);
    });
    originali.set(el, voce);
    return voce;
  }

  function applica(radice) {
    const base = radice || document;
    const elementi = [];
    if (base.matches && base.matches('[data-i18n],[data-i18n-attr]')) elementi.push(base);
    base.querySelectorAll('[data-i18n],[data-i18n-attr]').forEach(el => elementi.push(el));
    elementi.forEach(el => {
      const orig = ricorda(el);
      const chiave = el.getAttribute('data-i18n');
      if (chiave) {
        const html = lingua === 'en' && EN[chiave] !== undefined ? EN[chiave] : orig.html;
        if (el.innerHTML !== html) el.innerHTML = html;
      }
      (el.getAttribute('data-i18n-attr') || '').split(';').filter(Boolean).forEach(coppia => {
        const [nome, k] = coppia.split(':').map(x => x.trim());
        const v = lingua === 'en' && EN[k] !== undefined ? EN[k] : orig.attr[nome];
        if (v === null || v === undefined) el.removeAttribute(nome);
        else el.setAttribute(nome, v);
      });
    });
    if (!radice) {
      document.documentElement.lang = lingua;
      if (!originali.has(document)) {
        const meta = document.querySelector('meta[name="description"]');
        originali.set(document, { titolo: document.title, desc: meta ? meta.getAttribute('content') : '' });
      }
      const o = originali.get(document);
      document.title = lingua === 'en' ? EN.doc_titolo : o.titolo;
      document.querySelector('meta[name="description"]')?.setAttribute('content', lingua === 'en' ? EN.doc_desc : o.desc);
      document.querySelectorAll('[data-lingua]').forEach(b => {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-lingua') === lingua));
      });
    }
  }

  function imposta(nuova) {
    if (!LINGUE.includes(nuova) || nuova === lingua) return;
    lingua = nuova;
    try { root.localStorage.setItem(CHIAVE, lingua); } catch (_) {}
    applica();
    ascoltatori.forEach(fn => { try { fn(lingua); } catch (e) { console.error(e); } });
  }

  // Sceglie il testo giusto da una coppia { it, en }
  function scegli(testi) {
    return testi[lingua] !== undefined ? testi[lingua] : testi.it;
  }

  root.Lingua = {
    get: () => lingua,
    imposta,
    applica,
    scegli,
    suCambio: fn => ascoltatori.push(fn),
    locale: () => (lingua === 'en' ? 'en-GB' : 'it-IT')
  };
}(typeof self !== 'undefined' ? self : this));
