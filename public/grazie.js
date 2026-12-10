const thanksCopy = {
  en: { title: "Thank you, payment <span>complete!</span>", body: "You’ll receive your receipt by email shortly. I’ll get in touch to get you started.", back: "Back to home", doc: "Payment complete" },
  es: { title: "¡Gracias, pago <span>completado!</span>", body: "En breve recibirás el recibo por correo electrónico. Me pondré en contacto contigo para empezar.", back: "Volver al inicio", doc: "Pago completado" },
  de: { title: "Danke, Zahlung <span>abgeschlossen!</span>", body: "Du erhältst in Kürze die Quittung per E-Mail. Ich melde mich bei dir, damit wir starten können.", back: "Zur Startseite", doc: "Zahlung abgeschlossen" },
  fr: { title: "Merci, paiement <span>effectué !</span>", body: "Tu recevras bientôt le reçu par e-mail. Je te contacterai pour commencer.", back: "Retour à l’accueil", doc: "Paiement effectué" },
};

let thanksLanguage = "it";
try { thanksLanguage = localStorage.getItem("coaching.language") || "it"; } catch {}
const copy = thanksCopy[thanksLanguage];
if (copy) {
  document.documentElement.lang = thanksLanguage;
  document.title = `${copy.doc} | Saverio Lafronza`;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    // Only our own static strings above; the title one contains a <span>.
    if (key === "title") el.innerHTML = copy.title;
    else el.textContent = copy[key];
  });
}

// Drop the session id from the address bar once the page has loaded.
history.replaceState(null, "", window.location.pathname);
