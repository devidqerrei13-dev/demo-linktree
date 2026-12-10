const sliderTrack = document.querySelector(".plans-track");
const sliderCards = Array.from(document.querySelectorAll(".plans-slider .plan-card"));
const sliderDots = Array.from(document.querySelectorAll(".slider-dots button"));

function setActiveSlide(index) {
  sliderDots.forEach((dot, dotIndex) => {
    const isActive = dotIndex === index;
    dot.classList.toggle("active", isActive);
    dot.toggleAttribute("aria-current", isActive);
  });

}

function getSlideScrollLeft(card) {
  const trackBounds = sliderTrack.getBoundingClientRect();
  const cardBounds = card.getBoundingClientRect();
  const centeredLeft = sliderTrack.scrollLeft + cardBounds.left - trackBounds.left
    + cardBounds.width / 2 - sliderTrack.clientWidth / 2;
  return Math.max(0, Math.min(centeredLeft, sliderTrack.scrollWidth - sliderTrack.clientWidth));
}

function scrollToSlide(index, immediate = false) {
  const card = sliderCards[index];

  if (!card || !sliderTrack) {
    return;
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  sliderTrack.scrollTo({
    left: getSlideScrollLeft(card),
    behavior: immediate || prefersReducedMotion ? "instant" : "smooth",
  });
}

if (sliderTrack && sliderCards.length) {
  let scrollFrame = 0;

  sliderTrack.addEventListener("scroll", () => {
    cancelAnimationFrame(scrollFrame);

    scrollFrame = requestAnimationFrame(() => {
      const activeIndex = sliderCards.reduce(
        (closest, card, index) => {
          const distance = Math.abs(sliderTrack.scrollLeft - getSlideScrollLeft(card));
          return distance < closest.distance ? { index, distance } : closest;
        },
        { index: 0, distance: Number.POSITIVE_INFINITY }
      ).index;

      setActiveSlide(activeIndex);
    });
  });

  sliderDots.forEach((dot, index) => {
    dot.addEventListener("click", () => scrollToSlide(index));
  });

  const initialIndex = Math.max(0, sliderCards.findIndex((card) => card.classList.contains("featured")));
  setActiveSlide(initialIndex);
  requestAnimationFrame(() => scrollToSlide(initialIndex, true));
}

const planDetails = {
  basic: {
    kicker: "Pacchetto di ingresso",
    title: "Basic",
    description: "Per iniziare con una guida chiara e un metodo sostenibile, senza sovraccaricare il percorso.",
    items: [
      "Scheda di allenamento personalizzata in base al livello iniziale",
      "Progressione settimanale con obiettivi semplici e misurabili",
      "Linee guida pratiche su tecnica, frequenza e recupero",
      "Check mensile per valutare avanzamento e correzioni principali",
    ],
    duration: "Durata consigliata: 4 settimane",
    support: "Supporto: revisione mensile",
  },
  avanzato: {
    kicker: "Pacchetto più scelto",
    title: "Avanzato",
    description: "Per chi vuole un percorso completo, con più personalizzazione e monitoraggio costante.",
    items: [
      "Programmazione allenamento su forza, resistenza e composizione corporea",
      "Aggiornamento periodico della scheda in base ai risultati",
      "Check ogni 2 settimane con analisi di progressi, carichi e feedback",
      "Strategia abitudini, disciplina e gestione degli ostacoli",
    ],
    duration: "Durata consigliata: 8-12 settimane",
    support: "Supporto: check bisettimanale",
  },
  premium: {
    kicker: "Coaching completo",
    title: "Premium",
    description: "Per chi cerca massima cura, presenza e ottimizzazione del percorso fisico e mentale.",
    items: [
      "Piano completo con allenamento, monitoraggio performance e priorità settimanali",
      "Adattamenti rapidi in base a recupero, calendario e obiettivi",
      "Check ravvicinati con feedback dettagliato e tracciamento continuo",
      "Supporto prioritario per mantenere costanza, focus e direzione",
    ],
    duration: "Durata consigliata: 12+ settimane",
    support: "Supporto: prioritario e continuativo",
  },
  individuale: {
    kicker: "Preparazione sportiva",
    title: "Lezioni 1 a 1",
    description: "Che tu gareggi o pratichi sport per passione, partiamo dal tuo livello e dal tuo obiettivo per scegliere gli esercizi e regolare i carichi a ogni lezione.",
    items: [
      "Atletica: scatti brevi, balzi e lavoro di coordinazione in base alla tua specialità.",
      "Nuoto: esercizi a secco per la mobilità delle spalle, la stabilità del tronco e la forza nella bracciata.",
      "Corsa: uscite di fondo e ripetute dosate sulla distanza e sul ritmo che vuoi sostenere.",
      "Ciclismo: forza delle gambe e intervalli a cadenze diverse per affrontare salite e cambi di ritmo.",
    ],
    duration: "Formato: individuale",
    support: "Obiettivo: gara o pratica amatoriale",
  },
};

const modal = document.querySelector(".plan-modal");
const modalTitle = document.querySelector("#modal-title");
const modalKicker = document.querySelector("#modal-kicker");
const modalDescription = document.querySelector("#modal-description");
const modalList = document.querySelector("#modal-list");
const modalDuration = document.querySelector("#modal-duration");
const modalSupport = document.querySelector("#modal-support");
const modalCloseButton = document.querySelector(".modal-close");
let activeModalTrigger = null;

function openPlanModal(planKey, trigger) {
  const plan = planDetails[planKey];

  if (!plan || !modal) {
    return;
  }

  activeModalTrigger = trigger;
  modalKicker.textContent = translate(plan.kicker);
  modalTitle.textContent = translate(plan.title);
  modalDescription.textContent = translate(plan.description);
  modalDuration.textContent = translate(plan.duration);
  modalSupport.textContent = translate(plan.support);
  modalList.innerHTML = plan.items.map((item) => `<li>${translate(item)}</li>`).join("");
  modal.hidden = false;
  document.body.classList.add("modal-open");
  modalCloseButton?.focus();
}

function closePlanModal() {
  if (!modal || modal.hidden) {
    return;
  }

  modal.hidden = true;
  document.body.classList.remove("modal-open");

  if (activeModalTrigger) {
    activeModalTrigger.focus();
    activeModalTrigger = null;
  }
}

document.querySelectorAll("[data-plan]").forEach((button) => {
  button.addEventListener("click", () => openPlanModal(button.dataset.plan, button));
});

if (modal) {
  modal.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-modal]")) {
      closePlanModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closePlanModal();
    }
  });
}


// ---------------------------------------------------------------------------
// Stripe Checkout
// Prices come from Stripe via /api/plans; a plan with no active price in
// Stripe simply shows the "request info" button only.
// ---------------------------------------------------------------------------
const modalPurchase = document.querySelector("#modal-purchase");
const modalPrice = document.querySelector("#modal-price");
const modalBuy = document.querySelector("#modal-buy");
const modalBuyLabel = modalBuy?.querySelector(".modal-buy-label");
const modalError = document.querySelector("#modal-error");
const modalInfo = document.querySelector("#modal-info");
let activePlanKey = null;

const plansRequest = fetch("/api/plans", { headers: { Accept: "application/json" } })
  .then((response) => (response.ok ? response.json() : { plans: {} }))
  .then((data) => data.plans ?? {})
  .catch(() => ({}));

const intervalLabels = {
  day: ["al giorno", "ogni %n giorni"],
  week: ["a settimana", "ogni %n settimane"],
  month: ["al mese", "ogni %n mesi"],
  year: ["all'anno", "ogni %n anni"],
};

function formatPlanPrice(price) {
  const amount = new Intl.NumberFormat(currentLanguage, {
    style: "currency",
    currency: price.currency.toUpperCase(),
  }).format(price.amount / 100);

  if (!price.interval) {
    return amount;
  }

  const [single, multiple] = intervalLabels[price.interval] ?? [];
  if (!single) {
    return amount;
  }
  return price.intervalCount > 1
    ? `${amount} ${translate(multiple).replace("%n", price.intervalCount)}`
    : `${amount} ${translate(single)}`;
}

function setBuyLoading(isLoading) {
  modalBuy.disabled = isLoading;
  modalBuy.setAttribute("aria-busy", String(isLoading));
  modalBuyLabel.textContent = translate(isLoading ? "Reindirizzamento al pagamento…" : "Acquista ora");
}

async function renderPurchase(planKey) {
  activePlanKey = planKey;
  modalPurchase.hidden = true;
  modalError.hidden = true;
  modalInfo.classList.remove("secondary-action");
  setBuyLoading(false);

  const plans = await plansRequest;
  const price = plans[planKey];
  if (activePlanKey !== planKey || !price || price.amount == null) {
    return;
  }

  modalPrice.textContent = formatPlanPrice(price);
  modalPurchase.hidden = false;
  modalInfo.classList.add("secondary-action");
}

async function startCheckout() {
  if (!activePlanKey) {
    return;
  }
  setBuyLoading(true);
  modalError.hidden = true;

  try {
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ plan: activePlanKey, locale: currentLanguage }),
    });
    const data = await response.json().catch(() => ({}));
    const url = data.url ? new URL(data.url) : null;
    if (!response.ok || !url || url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") {
      throw new Error(data.error || "checkout_failed");
    }
    window.location.assign(url.href);
  } catch {
    setBuyLoading(false);
    modalError.textContent = translate("Non è stato possibile avviare il pagamento. Riprova o contattami.");
    modalError.hidden = false;
  }
}

modalBuy?.addEventListener("click", startCheckout);

document.querySelectorAll("[data-plan]").forEach((button) => {
  button.addEventListener("click", () => renderPurchase(button.dataset.plan));
});

// Restore the button if the user comes back with the browser's back button.
window.addEventListener("pageshow", (event) => {
  if (event.persisted && modalBuy) {
    setBuyLoading(false);
  }
});

const pageParams = new URLSearchParams(window.location.search);
if (pageParams.get("checkout") === "annullato") {
  const notice = document.createElement("p");
  notice.className = "checkout-notice";
  notice.setAttribute("role", "status");
  notice.textContent = translate("Pagamento annullato: nessun addebito è stato effettuato.");
  document.querySelector("#servizi")?.prepend(notice);
  history.replaceState(null, "", window.location.pathname + window.location.hash);
}
