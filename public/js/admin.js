const menuButton = document.getElementById("adminMenuButton");
const adminNavigation = document.getElementById("adminNavigation");

if (menuButton instanceof HTMLButtonElement && adminNavigation instanceof HTMLElement) {
  menuButton.addEventListener("click", () => {
    const isOpen = !adminNavigation.classList.contains("hidden");
    adminNavigation.classList.toggle("hidden", isOpen);
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Ouvrir la navigation" : "Fermer la navigation");
  });

  adminNavigation.addEventListener("click", (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest("a") &&
      !window.matchMedia("(min-width: 1024px)").matches
    ) {
      adminNavigation.classList.add("hidden");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Ouvrir la navigation");
    }
  });
}

/* ---------- Toasts ---------- */

const toastRegion = document.getElementById("adminToasts");

const toastStyles = {
  success: { icon: "circle-check", box: "border-[#b5d2a1] bg-white text-[#18392b]", accent: "bg-[#eef6e8] text-[#31563c]", bar: "bg-[#648343]" },
  error: { icon: "circle-alert", box: "border-[#e7b8ae] bg-white text-[#18392b]", accent: "bg-[#fff0ed] text-[#8a3425]", bar: "bg-[#a44936]" },
  info: { icon: "loader", box: "border-[#dfe5d9] bg-white text-[#18392b]", accent: "bg-[#f1f3ed] text-[#41632d]", bar: "bg-[#18392b]" },
};

function dismissToast(toast) {
  if (!toast.isConnected || toast.classList.contains("is-leaving")) return;
  toast.classList.add("is-leaving");
  toast.addEventListener("animationend", () => toast.remove(), { once: true });
}

function showToast(message, type = "success", duration = 4500) {
  if (!(toastRegion instanceof HTMLElement) || !message) return;
  const style = toastStyles[type] ?? toastStyles.success;

  const toast = document.createElement("div");
  toast.className = `admin-toast pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border p-3.5 pr-10 shadow-xl shadow-[#18392b]/10 ${style.box}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const icon = document.createElement("span");
  icon.className = `grid size-8 shrink-0 place-items-center rounded-full ${style.accent}`;
  icon.innerHTML = `<i data-lucide="${style.icon}" class="size-4${type === "info" ? " animate-spin" : ""}"></i>`;

  const text = document.createElement("p");
  text.className = "pt-1 text-sm font-semibold leading-snug";
  text.textContent = message;

  const close = document.createElement("button");
  close.type = "button";
  close.className = "absolute right-2 top-2 grid size-7 place-items-center rounded-full text-[#657568] transition hover:bg-[#f1f3ed]";
  close.setAttribute("aria-label", "Fermer la notification");
  close.innerHTML = '<i data-lucide="x" class="size-3.5"></i>';
  close.addEventListener("click", () => dismissToast(toast));

  toast.append(icon, text, close);

  if (duration > 0) {
    const bar = document.createElement("span");
    bar.className = `admin-toast-progress absolute inset-x-0 bottom-0 h-0.5 ${style.bar}`;
    bar.style.animationDuration = `${duration}ms`;
    toast.append(bar);
    let timer = window.setTimeout(() => dismissToast(toast), duration);
    toast.addEventListener("mouseenter", () => {
      window.clearTimeout(timer);
      bar.style.animationPlayState = "paused";
    });
    toast.addEventListener("mouseleave", () => {
      bar.style.animationPlayState = "running";
      timer = window.setTimeout(() => dismissToast(toast), 2000);
    });
  }

  toastRegion.append(toast);
  window.lucide?.createIcons();
  return toast;
}

window.adminToast = showToast;

/* ---------- Modales ---------- */

function openModal(dialog) {
  if (!(dialog instanceof HTMLDialogElement) || dialog.open) return;
  dialog.classList.remove("is-closing");
  dialog.showModal();
}

function closeModal(dialog) {
  if (!(dialog instanceof HTMLDialogElement) || !dialog.open || dialog.classList.contains("is-closing")) return;
  if (dialog.querySelector("[aria-busy='true']")) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    dialog.close();
    return;
  }
  dialog.classList.add("is-closing");
  dialog.addEventListener("animationend", () => {
    dialog.classList.remove("is-closing");
    dialog.close();
  }, { once: true });
}

const deleteProductDialog = document.getElementById("deleteProductDialog");
const deleteProductForm = document.querySelector("[data-delete-product-form]");
const deleteProductName = deleteProductDialog?.querySelector("[data-delete-product-name]");
const editProductDialog = document.getElementById("editProductDialog");
const editProductForm = document.querySelector("[data-edit-product-form]");

function fillEditForm(button) {
  if (!(editProductForm instanceof HTMLFormElement)) return;
  const data = button.dataset;
  editProductForm.action = `/admin/produits/${encodeURIComponent(data.productId ?? "")}/modifier`;
  const setValue = (name, value) => {
    const field = editProductForm.elements.namedItem(name);
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) {
      field.value = value ?? "";
    }
  };
  setValue("name", data.productName);
  setValue("category_id", data.productCategory);
  setValue("price_amount", data.productPrice);
  setValue("sale_unit", data.productUnit || "unité");
  setValue("description", data.productDescription);

  const upload = editProductForm.querySelector("[data-image-upload]");
  upload?.dispatchEvent(new CustomEvent("upload:reset"));
  const currentImage = editProductForm.querySelector("[data-current-image]");
  if (currentImage instanceof HTMLImageElement && data.productImage) currentImage.src = data.productImage;
}

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const openButton = target.closest("[data-modal-open]");
  if (openButton instanceof HTMLButtonElement) {
    const dialogId = openButton.dataset.modalOpen;
    openModal(dialogId ? document.getElementById(dialogId) : null);
    return;
  }

  const closeButton = target.closest("[data-modal-close]");
  if (closeButton instanceof HTMLButtonElement) {
    closeModal(closeButton.closest("dialog"));
    return;
  }

  const editButton = target.closest("[data-edit-product]");
  if (editButton instanceof HTMLButtonElement) {
    fillEditForm(editButton);
    openModal(editProductDialog);
    return;
  }

  const deleteButton = target.closest("[data-delete-product]");
  if (deleteButton instanceof HTMLButtonElement &&
      deleteProductDialog instanceof HTMLDialogElement &&
      deleteProductForm instanceof HTMLFormElement) {
    const productId = deleteButton.dataset.productId;
    if (!productId) return;
    deleteProductForm.action = `/admin/produits/${encodeURIComponent(productId)}/supprimer`;
    if (deleteProductName instanceof HTMLElement) {
      deleteProductName.textContent = deleteButton.dataset.productName ?? "ce produit";
    }
    openModal(deleteProductDialog);
  }
});

document.querySelectorAll("[data-admin-modal]").forEach((dialog) => {
  if (!(dialog instanceof HTMLDialogElement)) return;
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeModal(dialog);
  });
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeModal(dialog);
  });
});

/* ---------- Spinners de soumission ---------- */

function setButtonLoading(button) {
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  const width = button.getBoundingClientRect().width;
  if (width) button.style.minWidth = `${width}px`;
  const label = button.querySelector("[data-button-label]");
  if (label instanceof HTMLElement && button.dataset.loadingLabel) {
    label.textContent = button.dataset.loadingLabel;
  }
  let spinner = button.querySelector("[data-button-spinner]");
  if (!(spinner instanceof HTMLElement)) {
    spinner = document.createElement("span");
    spinner.className = "admin-spinner";
    spinner.setAttribute("aria-hidden", "true");
    button.prepend(spinner);
  }
  spinner.hidden = false;
}

document.querySelectorAll("form[method='post']").forEach((form) => {
  form.addEventListener("submit", (event) => {
    const button = form.querySelector("button[type='submit']");
    if (!(button instanceof HTMLButtonElement)) return;
    if (button.disabled) {
      event.preventDefault();
      return;
    }
    // Laisse le navigateur envoyer le formulaire avant de désactiver le bouton.
    window.setTimeout(() => setButtonLoading(button), 0);
    form.querySelectorAll("button[data-modal-close]").forEach((closeButton) => {
      if (closeButton instanceof HTMLButtonElement) closeButton.disabled = true;
    });
  });
});

window.addEventListener("pageshow", (event) => {
  // Retour arrière depuis le cache : évite des boutons bloqués en chargement.
  if (event.persisted && document.querySelector("button[aria-busy='true']")) window.location.reload();
});

/* ---------- Upload d'image ---------- */

document.querySelectorAll("[data-image-upload]").forEach((upload) => {
  if (!(upload instanceof HTMLElement)) return;

  const input = upload.querySelector("[data-image-input]");
  const dropzone = upload.querySelector("[data-image-dropzone]");
  const browseButton = upload.querySelector("[data-browse-image]");
  const clearButton = upload.querySelector("[data-clear-image]");
  const emptyState = upload.querySelector("[data-upload-empty]");
  const previewState = upload.querySelector("[data-upload-preview]");
  const previewImage = upload.querySelector("[data-upload-preview-image]");
  const fileName = upload.querySelector("[data-upload-file-name]");

  if (!(input instanceof HTMLInputElement) ||
      !(dropzone instanceof HTMLElement) ||
      !(emptyState instanceof HTMLElement) ||
      !(previewState instanceof HTMLElement)) return;

  const showFile = (file) => {
    if (!(file instanceof File)) return;
    if (previewImage instanceof HTMLImageElement) {
      previewImage.src = URL.createObjectURL(file);
      previewImage.alt = file.name;
    }
    if (fileName instanceof HTMLElement) fileName.textContent = file.name;
    emptyState.hidden = true;
    previewState.hidden = false;
  };

  const clearFile = () => {
    input.value = "";
    if (previewImage instanceof HTMLImageElement) previewImage.removeAttribute("src");
    if (fileName instanceof HTMLElement) fileName.textContent = "";
    emptyState.hidden = false;
    previewState.hidden = true;
  };

  upload.addEventListener("upload:reset", clearFile);

  if (browseButton instanceof HTMLButtonElement) {
    browseButton.addEventListener("click", (event) => {
      event.stopPropagation();
      input.click();
    });
  }

  if (clearButton instanceof HTMLButtonElement) {
    clearButton.addEventListener("click", (event) => {
      event.stopPropagation();
      clearFile();
    });
  }

  dropzone.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || !event.target.closest("button")) {
      input.click();
    }
  });

  dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      input.click();
    }
  });

  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("La photo dépasse la limite de 5 Mo.", "error");
      clearFile();
      return;
    }
    showFile(file);
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.add("border-[#648343]", "bg-[#eef3e7]");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.remove("border-[#648343]", "bg-[#eef3e7]");
    });
  });

  dropzone.addEventListener("drop", (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("Choisissez une image JPEG, PNG ou WebP.", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("La photo dépasse la limite de 5 Mo.", "error");
      return;
    }
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    showFile(file);
  });
});

document.addEventListener("DOMContentLoaded", () => {
  window.lucide?.createIcons();

  if (toastRegion instanceof HTMLElement && toastRegion.dataset.initialToastMessage) {
    showToast(toastRegion.dataset.initialToastMessage, toastRegion.dataset.initialToastType ?? "success");
  }

  const url = new URL(window.location.href);
  if (url.searchParams.has("status") || url.searchParams.has("error")) {
    url.searchParams.delete("status");
    url.searchParams.delete("error");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  document.querySelectorAll("[data-admin-modal][data-auto-open='true']").forEach((dialog) => {
    openModal(dialog);
  });
});
