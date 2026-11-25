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

const deleteProductDialog = document.getElementById("deleteProductDialog");
const deleteProductForm = document.querySelector("[data-delete-product-form]");
const deleteProductName = deleteProductDialog?.querySelector("[data-delete-product-name]");

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const openButton = target.closest("[data-modal-open]");
  if (openButton instanceof HTMLButtonElement) {
    const dialogId = openButton.dataset.modalOpen;
    const dialog = dialogId ? document.getElementById(dialogId) : null;
    if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    return;
  }

  const closeButton = target.closest("[data-modal-close]");
  if (closeButton instanceof HTMLButtonElement) {
    const dialog = closeButton.closest("dialog");
    if (dialog instanceof HTMLDialogElement && dialog.open) dialog.close();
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
    deleteProductDialog.showModal();
  }
});

document.querySelectorAll("[data-admin-modal]").forEach((dialog) => {
  if (!(dialog instanceof HTMLDialogElement)) return;
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
});

document.querySelectorAll("form[method='post']").forEach((form) => {
  form.addEventListener("submit", () => {
    const button = form.querySelector("button[type='submit']");
    if (!(button instanceof HTMLButtonElement) || button.disabled) return;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    const label = button.querySelector("[data-button-label]");
    const spinner = button.querySelector("[data-button-spinner]");
    if (label instanceof HTMLElement) {
      label.textContent = button.dataset.loadingLabel ?? "Traitement…";
    }
    if (spinner instanceof HTMLElement) spinner.hidden = false;
    else {
      const fallbackSpinner = document.createElement("span");
      fallbackSpinner.className = "size-4 animate-spin rounded-full border-2 border-current/40 border-t-current";
      fallbackSpinner.setAttribute("aria-hidden", "true");
      button.append(fallbackSpinner);
    }
  });
});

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
    if (file) showFile(file);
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
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    showFile(file);
  });
});

document.addEventListener("DOMContentLoaded", () => {
  window.lucide?.createIcons();
  document.querySelectorAll("[data-admin-modal][data-auto-open='true']").forEach((dialog) => {
    if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
  });
});
