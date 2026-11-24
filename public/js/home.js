const icons = () => window.lucide?.createIcons();

const menuButton = document.getElementById("menuButton");
const mobileMenu = document.getElementById("mobileMenu");

if (menuButton instanceof HTMLButtonElement && mobileMenu instanceof HTMLElement) {
  const setMenuOpen = (open) => {
    mobileMenu.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    menuButton.innerHTML = `<i data-lucide="${open ? "x" : "menu"}" class="size-6"></i>`;
    icons();
  };

  menuButton.addEventListener("click", () => setMenuOpen(mobileMenu.hidden));
  mobileMenu.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) setMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileMenu.hidden) setMenuOpen(false);
  });
}

const productDialog = document.getElementById("productDialog");
const productSelect = document.getElementById("productSelect");
const requestType = document.getElementById("requestType");

if (productDialog instanceof HTMLDialogElement) {
  const dialogImage = productDialog.querySelector("[data-dialog-image]");
  const dialogLabel = productDialog.querySelector("[data-dialog-label]");
  const dialogTitle = productDialog.querySelector("[data-dialog-title]");
  const dialogDescription = productDialog.querySelector("[data-dialog-description]");
  const dialogUnit = productDialog.querySelector("[data-dialog-unit]");
  let selectedProductName = "";

  document.querySelectorAll("[data-product-open]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!(button instanceof HTMLButtonElement)) return;
      selectedProductName = button.dataset.productName ?? "";

      if (dialogImage instanceof HTMLImageElement) {
        dialogImage.src = button.dataset.productImage ?? "";
        dialogImage.alt = `${selectedProductName} — illustration`;
      }
      if (dialogLabel instanceof HTMLElement) dialogLabel.textContent = button.dataset.productLabel ?? "";
      if (dialogTitle instanceof HTMLElement) dialogTitle.textContent = selectedProductName;
      if (dialogDescription instanceof HTMLElement) {
        dialogDescription.textContent = button.dataset.productDescription ?? "";
      }
      if (dialogUnit instanceof HTMLElement) dialogUnit.textContent = button.dataset.productUnit ?? "";

      productDialog.showModal();
      icons();
    });
  });

  const requestProductButton = productDialog.querySelector("[data-request-product]");
  requestProductButton?.addEventListener("click", () => {
    if (productSelect instanceof HTMLSelectElement) productSelect.value = selectedProductName;
    if (requestType instanceof HTMLSelectElement) requestType.value = "Information produit";
    productDialog.close();
    window.location.hash = "contact";
    const firstInput = document.querySelector("#contactForm input");
    if (firstInput instanceof HTMLElement) firstInput.focus({ preventScroll: true });
  });
}

document.querySelectorAll("[data-pro]").forEach((link) => {
  link.addEventListener("click", () => {
    if (requestType instanceof HTMLSelectElement) requestType.value = "Commande en gros / devis";
  });
});

const contactForm = document.getElementById("contactForm");
const formResult = document.getElementById("formResult");
const preparedMessage = document.getElementById("preparedMessage");
const resultText = document.getElementById("resultText");
const sendWhatsApp = document.getElementById("sendWhatsApp");

if (
  contactForm instanceof HTMLFormElement &&
  formResult instanceof HTMLElement &&
  preparedMessage instanceof HTMLTextAreaElement &&
  resultText instanceof HTMLElement
) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(contactForm);
    const typeField = contactForm.querySelector("[name='type']");
    const requestLabel = typeField instanceof HTMLSelectElement
      ? typeField.selectedOptions[0]?.textContent ?? "Demande"
      : "Demande";
    const message = [
      "Bonjour Fermora,",
      "",
      requestLabel,
      `Produit : ${String(formData.get("product") || "Non précisé")}`,
      `Nom : ${String(formData.get("name") || "")}`,
      `Téléphone : ${String(formData.get("phone") || "")}`,
      `Email : ${String(formData.get("email") || "Non renseigné")}`,
      "",
      String(formData.get("message") || ""),
    ].join("\n");

    preparedMessage.value = message;
    resultText.textContent = "Votre message est prêt. Aucun envoi automatique n’a été effectué.";
    formResult.hidden = false;

    const whatsappNumber = contactForm.dataset.whatsapp ?? "";
    if (sendWhatsApp instanceof HTMLAnchorElement && /^\d{8,15}$/.test(whatsappNumber)) {
      sendWhatsApp.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
      sendWhatsApp.hidden = false;
    }
  });
}

const copyMessage = document.getElementById("copyMessage");
if (copyMessage instanceof HTMLButtonElement && preparedMessage instanceof HTMLTextAreaElement) {
  copyMessage.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(preparedMessage.value);
      if (resultText instanceof HTMLElement) resultText.textContent = "Message copié.";
    } catch {
      preparedMessage.select();
      if (resultText instanceof HTMLElement) {
        resultText.textContent = "Sélectionnez et copiez le message manuellement.";
      }
    }
  });
}

const privacyButton = document.getElementById("privacyButton");
const privacyDialog = document.getElementById("privacyDialog");
if (privacyButton instanceof HTMLButtonElement && privacyDialog instanceof HTMLDialogElement) {
  privacyButton.addEventListener("click", () => privacyDialog.showModal());
}

const backTop = document.getElementById("backTop");
if (backTop instanceof HTMLButtonElement) {
  window.addEventListener("scroll", () => {
    backTop.hidden = window.scrollY < 650;
  }, { passive: true });
  backTop.addEventListener("click", () => {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    window.scrollTo({ top: 0, behavior });
  });
}

if (
  "IntersectionObserver" in window &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.animate(
          [{ opacity: 0.15, transform: "translateY(22px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)", fill: "none" },
        );
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));
}

document.addEventListener("DOMContentLoaded", icons);
