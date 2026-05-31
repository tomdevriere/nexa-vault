import QRCode from "qrcode";
import "./styles.css";
import {
  NETWORKS,
  STORAGE_KEY,
  buildPaymentProfile,
  createRoute,
  decryptBackup,
  encryptBackup,
  getNetwork,
  getNetworkLabel,
  getQrPayload,
  parsePublicRoutes,
  serializePublicRoutes,
  shortenAddress,
  validateAddress
} from "./wallet.js";

const app = document.querySelector("#app");
const state = {
  routes: parsePublicRoutes(localStorage.getItem(STORAGE_KEY)),
  selectedRouteId: "",
  search: "",
  activeFilter: "all"
};

function escapeHtml(value = "") {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function persistRoutes() {
  localStorage.setItem(STORAGE_KEY, serializePublicRoutes(state.routes));
}

function getFilteredRoutes() {
  const query = state.search.trim().toLowerCase();
  return state.routes.filter((route) => {
    const matchesFilter = state.activeFilter === "all" || route.networkId === state.activeFilter;
    const haystack = [
      route.assetSymbol,
      route.assetName,
      route.address,
      route.customNetworkName,
      getNetworkLabel(route)
    ]
      .join(" ")
      .toLowerCase();
    return matchesFilter && (!query || haystack.includes(query));
  });
}

function buttonIcon(path) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"></path></svg>`;
}

const icons = {
  add: "M12 5v14M5 12h14",
  copy: "M8 8h11v11H8zM5 5h11v3M5 5v11h3",
  download: "M12 3v12m0 0 4-4m-4 4-4-4M5 19h14",
  upload: "M12 15V3m0 0 4 4m-4-4L8 7M5 19h14",
  trash: "M4 7h16m-10 4v5m4-5v5m-7-9 1 13h8l1-13M9 7V4h6v3",
  close: "M6 6l12 12M18 6 6 18",
  shield: "M12 3l7 3v5c0 4.5-2.8 8.5-7 10-4.2-1.5-7-5.5-7-10V6l7-3z",
  eye: "M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  bot: "M8 7V5m8 2V5m-9 6h.01M17 11h.01M9 15h6m-9 4h12a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z"
};

function render() {
  const filteredRoutes = getFilteredRoutes();
  const uniqueNetworks = new Set(state.routes.map((route) => route.networkId)).size;
  const selectedRoute = state.routes.find((route) => route.id === state.selectedRouteId);

  app.innerHTML = `
    <main class="shell">
      <header class="topbar">
        <a class="brand" href="#" aria-label="Nexa Vault, accueil">
          <span class="brand-mark">N</span>
          <span>Nexa <strong>Vault</strong></span>
        </a>
        <div class="topbar-actions">
          <span class="status-pill"><span class="status-dot"></span> Local & non-custodial</span>
          <button class="icon-button" data-action="open-security" aria-label="Voir les regles de securite">
            ${buttonIcon(icons.shield)}
          </button>
        </div>
      </header>

      <section class="hero">
        <div>
          <p class="eyebrow">PUBLIC RECEIVE VAULT</p>
          <h1>Tes adresses crypto.<br /><span>Toujours sous ton controle.</span></h1>
          <p class="hero-copy">
            Centralise tes destinations de paiement, recois sur plusieurs reseaux et branche tes futurs bots
            sans jamais partager une cle privee.
          </p>
          <div class="hero-actions">
            <button class="primary-button" data-action="open-add">
              ${buttonIcon(icons.add)} Ajouter une adresse
            </button>
            <button class="secondary-button" data-action="export-profile" ${state.routes.length ? "" : "disabled"}>
              ${buttonIcon(icons.bot)} Profil pour bots
            </button>
          </div>
        </div>
        <aside class="security-card">
          <div class="security-icon">${buttonIcon(icons.shield)}</div>
          <div>
            <p class="eyebrow">REGLE D'OR</p>
            <h2>Aucune seed. Aucune cle privee.</h2>
            <p>Ce site ne stocke que des adresses publiques de reception dans ce navigateur.</p>
          </div>
        </aside>
      </section>

      <section class="stats-grid" aria-label="Resume du portefeuille">
        <article class="stat-card">
          <span class="stat-label">Destinations</span>
          <strong>${state.routes.length}</strong>
          <small>adresses publiques</small>
        </article>
        <article class="stat-card">
          <span class="stat-label">Reseaux</span>
          <strong>${uniqueNetworks}</strong>
          <small>configures localement</small>
        </article>
        <article class="stat-card stat-wide">
          <span class="stat-label">Donnees</span>
          <strong>100% locales</strong>
          <small>Rien n'est transmis a un serveur</small>
        </article>
      </section>

      <section class="vault-section">
        <div class="section-heading">
          <div>
            <p class="eyebrow">DESTINATIONS DE PAIEMENT</p>
            <h2>Mon coffre public</h2>
          </div>
          <div class="section-tools">
            <label class="search-field">
              <span class="visually-hidden">Rechercher une adresse</span>
              <input type="search" data-search placeholder="Rechercher un actif ou un reseau" value="${escapeHtml(state.search)}" />
            </label>
            <button class="secondary-button compact" data-action="open-backup">
              ${buttonIcon(icons.download)} Sauvegarde
            </button>
          </div>
        </div>

        <div class="filter-row" role="group" aria-label="Filtrer par reseau">
          <button class="filter-chip ${state.activeFilter === "all" ? "active" : ""}" data-filter="all">Tous</button>
          ${NETWORKS.filter((network) => network.id !== "custom")
            .slice(0, 6)
            .map(
              (network) => `
                <button class="filter-chip ${state.activeFilter === network.id ? "active" : ""}" data-filter="${network.id}">
                  ${network.shortName}
                </button>
              `
            )
            .join("")}
        </div>

        ${
          filteredRoutes.length
            ? `<div class="route-grid">${filteredRoutes.map(renderRouteCard).join("")}</div>`
            : renderEmptyState()
        }
      </section>

      <footer>
        <span>Nexa Vault</span>
        <span>Reception multi-reseaux, sans garde de fonds</span>
      </footer>
    </main>

    <div class="modal-layer" data-modal-layer hidden></div>
    <div class="toast" data-toast role="status" aria-live="polite"></div>
  `;

  bindEvents();

  if (selectedRoute) {
    openReceiveModal(selectedRoute);
  }
}

function renderRouteCard(route) {
  const network = getNetwork(route.networkId);
  return `
    <article class="route-card">
      <div class="route-card-top">
        <span class="coin-icon" style="--coin-color: ${network.color}">${escapeHtml(network.icon)}</span>
        <div>
          <h3>${escapeHtml(route.assetSymbol)}</h3>
          <p>${escapeHtml(getNetworkLabel(route))}</p>
        </div>
        <button class="more-button" data-action="delete-route" data-route-id="${route.id}" aria-label="Supprimer ${escapeHtml(
          route.assetSymbol
        )}">
          ${buttonIcon(icons.trash)}
        </button>
      </div>
      <div class="address-box">
        <span>${escapeHtml(shortenAddress(route.address))}</span>
        <button data-action="copy-address" data-route-id="${route.id}" aria-label="Copier l'adresse ${escapeHtml(
          route.assetSymbol
        )}">${buttonIcon(icons.copy)}</button>
      </div>
      ${
        route.memo
          ? `<p class="memo-line"><span>${escapeHtml(getNetwork(route.networkId).memoLabel || "Memo")}</span> ${escapeHtml(
              route.memo
            )}</p>`
          : ""
      }
      <button class="receive-button" data-action="receive-route" data-route-id="${route.id}">Recevoir</button>
    </article>
  `;
}

function renderEmptyState() {
  const hasRoutes = state.routes.length > 0;
  return `
    <div class="empty-state">
      <span class="empty-orb">${buttonIcon(hasRoutes ? icons.eye : icons.add)}</span>
      <h3>${hasRoutes ? "Aucun resultat" : "Ton coffre est vide"}</h3>
      <p>${
        hasRoutes
          ? "Essaie une autre recherche ou affiche tous les reseaux."
          : "Ajoute ta premiere adresse publique pour commencer a recevoir des cryptos."
      }</p>
      ${
        hasRoutes
          ? `<button class="secondary-button" data-action="clear-filters">Effacer les filtres</button>`
          : `<button class="primary-button" data-action="open-add">${buttonIcon(icons.add)} Ajouter une adresse</button>`
      }
    </div>
  `;
}

function bindEvents() {
  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", handleAction);
  });

  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeFilter = button.dataset.filter;
      render();
    });
  });

  document.querySelector("[data-search]").addEventListener("input", (event) => {
    state.search = event.target.value;
    render();
    document.querySelector("[data-search]").focus();
  });
}

function handleAction(event) {
  const action = event.currentTarget.dataset.action;
  const routeId = event.currentTarget.dataset.routeId;

  if (action === "open-add") openAddModal();
  if (action === "open-backup") openBackupModal();
  if (action === "open-security") openSecurityModal();
  if (action === "close-modal") closeModal();
  if (action === "receive-route") {
    state.selectedRouteId = routeId;
    openReceiveModal(state.routes.find((route) => route.id === routeId));
  }
  if (action === "copy-address") copyAddress(routeId);
  if (action === "delete-route") deleteRoute(routeId);
  if (action === "export-profile") exportPaymentProfile();
  if (action === "clear-filters") {
    state.search = "";
    state.activeFilter = "all";
    render();
  }
}

function showModal(content) {
  const layer = document.querySelector("[data-modal-layer]");
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal-backdrop" data-action="close-modal"></div>
    <section class="modal-card" role="dialog" aria-modal="true">
      ${content}
    </section>
  `;
  layer.querySelectorAll("[data-action='close-modal']").forEach((button) => {
    button.addEventListener("click", closeModal);
  });
}

function closeModal() {
  state.selectedRouteId = "";
  const layer = document.querySelector("[data-modal-layer]");
  layer.hidden = true;
  layer.innerHTML = "";
}

function modalHeader(eyebrow, title) {
  return `
    <div class="modal-header">
      <div>
        <p class="eyebrow">${eyebrow}</p>
        <h2>${title}</h2>
      </div>
      <button class="icon-button" data-action="close-modal" aria-label="Fermer">${buttonIcon(icons.close)}</button>
    </div>
  `;
}

function openAddModal() {
  showModal(`
    ${modalHeader("NOUVELLE DESTINATION", "Ajouter une adresse publique")}
    <form class="modal-form" data-add-form>
      <label>
        <span>Reseau</span>
        <select name="networkId">
          ${NETWORKS.map(
            (network) => `<option value="${network.id}">${escapeHtml(network.name)} - ${escapeHtml(network.hint)}</option>`
          ).join("")}
        </select>
      </label>
      <label data-custom-network hidden>
        <span>Nom du reseau</span>
        <input name="customNetworkName" placeholder="Ex. Cosmos Hub" />
      </label>
      <div class="form-columns">
        <label>
          <span>Symbole de l'actif</span>
          <input name="assetSymbol" placeholder="ETH" maxlength="16" />
        </label>
        <label>
          <span>Nom de l'actif <small>optionnel</small></span>
          <input name="assetName" placeholder="Ether" maxlength="50" />
        </label>
      </div>
      <label>
        <span>Adresse publique de reception</span>
        <input name="address" placeholder="${NETWORKS[0].placeholder}" autocomplete="off" spellcheck="false" required />
        <small class="field-hint" data-address-hint>${NETWORKS[0].hint}</small>
        <small class="field-error" data-address-error></small>
      </label>
      <label data-memo-field hidden>
        <span data-memo-label>Memo</span>
        <input name="memo" placeholder="Optionnel selon le portefeuille destinataire" maxlength="100" />
      </label>
      <label>
        <span>Note privee locale <small>optionnel</small></span>
        <input name="note" placeholder="Ex. Adresse principale" maxlength="80" />
      </label>
      <div class="warning-banner">
        ${buttonIcon(icons.shield)}
        <span>Colle uniquement une adresse publique. Une seed ou cle privee sera refusee.</span>
      </div>
      <button class="primary-button full-width" type="submit">Enregistrer l'adresse</button>
    </form>
  `);

  const form = document.querySelector("[data-add-form]");
  const networkSelect = form.elements.networkId;
  const addressInput = form.elements.address;
  const memoField = form.querySelector("[data-memo-field]");
  const customNetworkField = form.querySelector("[data-custom-network]");

  function updateNetworkFields() {
    const network = getNetwork(networkSelect.value);
    addressInput.placeholder = network.placeholder;
    form.querySelector("[data-address-hint]").textContent = network.hint;
    form.elements.assetSymbol.placeholder = network.symbol || "TOKEN";
    customNetworkField.hidden = network.id !== "custom";
    memoField.hidden = !network.memoLabel;
    form.querySelector("[data-memo-label]").textContent = network.memoLabel || "Memo";
  }

  networkSelect.addEventListener("change", updateNetworkFields);
  updateNetworkFields();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const values = Object.fromEntries(formData.entries());
    const error = validateAddress(values.networkId, values.address);
    form.querySelector("[data-address-error]").textContent = error;

    if (values.networkId === "custom" && !values.customNetworkName.trim()) {
      form.querySelector("[data-address-error]").textContent = "Ajoute le nom du reseau personnalise.";
      return;
    }

    if (error) return;

    state.routes.unshift(createRoute(values));
    persistRoutes();
    closeModal();
    render();
    showToast("Adresse publique ajoutee.");
  });
}

async function openReceiveModal(route) {
  const network = getNetwork(route.networkId);
  showModal(`
    ${modalHeader(`RECEVOIR ${escapeHtml(route.assetSymbol)}`, escapeHtml(getNetworkLabel(route)))}
    <div class="receive-layout">
      <div class="qr-frame">
        <img data-qr-image alt="QR code de l'adresse ${escapeHtml(route.assetSymbol)}" />
      </div>
      <div class="receive-details">
        <span class="coin-icon large" style="--coin-color: ${network.color}">${escapeHtml(network.icon)}</span>
        <h3>${escapeHtml(route.assetSymbol)}</h3>
        <p>Envoie uniquement des actifs compatibles avec <strong>${escapeHtml(getNetworkLabel(route))}</strong>.</p>
        <div class="full-address">${escapeHtml(route.address)}</div>
        ${
          route.memo
            ? `<div class="memo-banner"><strong>${escapeHtml(network.memoLabel || "Memo")} :</strong> ${escapeHtml(
                route.memo
              )}</div>`
            : ""
        }
        <button class="primary-button full-width" data-copy-receive>
          ${buttonIcon(icons.copy)} Copier l'adresse
        </button>
      </div>
    </div>
  `);
  document.querySelector("[data-copy-receive]").addEventListener("click", () => copyText(route.address));

  try {
    document.querySelector("[data-qr-image]").src = await QRCode.toDataURL(getQrPayload(route), {
      width: 340,
      margin: 2,
      color: { dark: "#10142c", light: "#ffffff" }
    });
  } catch {
    showToast("Le QR code n'a pas pu etre genere.");
  }
}

function openBackupModal() {
  showModal(`
    ${modalHeader("SAUVEGARDE", "Exporter ou restaurer")}
    <div class="backup-grid">
      <form class="backup-panel" data-export-form>
        <span class="backup-icon">${buttonIcon(icons.download)}</span>
        <h3>Exporter chiffre</h3>
        <p>Telecharge une copie chiffree de tes adresses publiques et notes locales.</p>
        <label>
          <span>Mot de passe de sauvegarde</span>
          <input name="password" type="password" minlength="10" required autocomplete="new-password" />
        </label>
        <button class="secondary-button full-width" type="submit" ${state.routes.length ? "" : "disabled"}>
          Telecharger la sauvegarde
        </button>
      </form>
      <form class="backup-panel" data-import-form>
        <span class="backup-icon">${buttonIcon(icons.upload)}</span>
        <h3>Restaurer</h3>
        <p>Importe une sauvegarde Nexa Vault et remplace les adresses de ce navigateur.</p>
        <label>
          <span>Fichier chiffre</span>
          <input name="backup" type="file" accept="application/json,.json" required />
        </label>
        <label>
          <span>Mot de passe</span>
          <input name="password" type="password" required autocomplete="current-password" />
        </label>
        <button class="secondary-button full-width" type="submit">Restaurer la sauvegarde</button>
      </form>
    </div>
  `);
  document.querySelector("[data-export-form]").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const password = new FormData(event.currentTarget).get("password");
      const backup = await encryptBackup(state.routes, password);
      downloadJson("nexa-vault-backup.json", backup);
      showToast("Sauvegarde chiffree telechargee.");
    } catch (error) {
      showToast(error.message);
    }
  });

  document.querySelector("[data-import-form]").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const formData = new FormData(event.currentTarget);
      const backup = JSON.parse(await formData.get("backup").text());
      state.routes = await decryptBackup(backup, formData.get("password"));
      persistRoutes();
      closeModal();
      render();
      showToast("Sauvegarde restauree.");
    } catch (error) {
      showToast(error.message);
    }
  });
}

function openSecurityModal() {
  showModal(`
    ${modalHeader("SECURITE", "Ce que Nexa Vault fait - et ne fait pas")}
    <div class="security-list">
      <article>
        <span>01</span>
        <div><h3>Reception seulement</h3><p>Le site affiche tes adresses publiques et genere des QR codes de reception.</p></div>
      </article>
      <article>
        <span>02</span>
        <div><h3>Pas de cle privee</h3><p>Il ne demande, ne stocke et ne transmet jamais de seed ou de cle privee.</p></div>
      </article>
      <article>
        <span>03</span>
        <div><h3>Bots limites aux paiements entrants</h3><p>Le profil public permet a un bot de choisir une destination de paiement, jamais de depenser tes fonds.</p></div>
      </article>
    </div>
  `);
}

function deleteRoute(routeId) {
  const route = state.routes.find((item) => item.id === routeId);
  if (!route || !confirm(`Supprimer la destination ${route.assetSymbol} ?`)) return;
  state.routes = state.routes.filter((item) => item.id !== routeId);
  persistRoutes();
  render();
  showToast("Adresse supprimee du coffre local.");
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    showToast("Adresse copiee.");
  } catch {
    showToast("Copie impossible dans ce navigateur.");
  }
}

function copyAddress(routeId) {
  const route = state.routes.find((item) => item.id === routeId);
  if (route) copyText(route.address);
}

function exportPaymentProfile() {
  downloadJson("nexa-vault-public-payment-profile.json", buildPaymentProfile(state.routes));
  showToast("Profil public pour bots telecharge.");
}

function downloadJson(filename, value) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob);
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(anchor.href);
}

let toastTimeout;
function showToast(message) {
  const toast = document.querySelector("[data-toast]");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("visible"), 3000);
}

render();
