document.addEventListener('DOMContentLoaded', async () => {
  const byId = id => document.getElementById(id);
  const list = byId('promptList');
  const search = byId('searchInput');
  const categories = byId('categoriesBar');
  const editor = byId('addModal');
  const titleField = byId('newTitle');
  const categoryField = byId('newCategory');
  const keywordsField = byId('newTriggers');
  const textField = byId('newText');
  const saveButton = byId('btnSavePrompt');
  const addButton = byId('btnAddPrompt');
  const siteButton = byId('btnToggleSite');
  const manageSites = byId('btnManageSites');
  const siteList = byId('sitesList');
  const status = byId('status');
  const editorStatus = byId('editorStatus');
  const sectionDialog = byId('sectionDialog');
  const sectionName = byId('sectionName');
  const sectionStatus = byId('sectionStatus');
  const sectionSave = byId('btnSaveSection');
  const addSection = byId('btnAddSection');

  byId('brandIcon').innerHTML = `${PROMPTY_ICONS.sparkles}`;
  byId('searchIcon').innerHTML = PROMPTY_ICONS.search;
  manageSites.innerHTML = PROMPTY_ICONS.settings;
  addSection.innerHTML = PROMPTY_ICONS.plus;
  addButton.innerHTML = `${PROMPTY_ICONS.plus} <span>Nuovo prompt</span>`;

  let allPrompts = [];
  let usage = {};
  let customSections = [];
  let sections = [];
  let category = 'TUTTI';
  let editingId = null;
  let activeSite;
  let sites = [];
  let changingSite = false;

  function empty(container, message) {
    const line = document.createElement('p');
    line.className = 'empty';
    line.textContent = message;
    container.append(line);
  }

  function refreshSections() {
    sections = getPromptSections(customSections, allPrompts);
    const filters = [
      { id: 'TUTTI', label: 'Tutti' },
      { id: 'PIU_UTILIZZATI', label: 'Più usati' },
      ...sections
    ];
    categories.replaceChildren(...filters.map(filter => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cat-chip';
      button.dataset.cat = filter.id;
      button.textContent = filter.label;
      return button;
    }));
  }

  function updatePrompts(prompts, selected = category) {
    allPrompts = prompts;
    const scroll = categories.scrollLeft;
    refreshSections();
    selectCategory([...categories.children].some(button => button.dataset.cat === selected) ? selected : 'TUTTI');
    categories.scrollLeft = scroll;
  }

  function selectCategory(value) {
    category = value;
    for (const chip of categories.querySelectorAll('.cat-chip')) {
      const selected = chip.dataset.cat === category;
      chip.classList.toggle('active', selected);
      chip.setAttribute('aria-pressed', selected);
    }
    renderPrompts();
  }

  function renderPrompts() {
    const query = search.value.trim().toLowerCase();
    list.replaceChildren();
    const prompts = allPrompts.filter(prompt => {
      const matches = [prompt.title, prompt.text, ...(prompt.triggers ?? [])]
        .some(value => value.toLowerCase().includes(query));
      if (!matches) return false;
      if (category === 'TUTTI') return true;
      if (category === 'PIU_UTILIZZATI') return usage[prompt.id]?.count > 0;
      return prompt.category === category;
    });

    if (category === 'PIU_UTILIZZATI') {
      prompts.sort((a, b) => usage[b.id].count - usage[a.id].count || usage[b.id].lastUsed - usage[a.id].lastUsed);
    }
    if (!prompts.length) {
      const message = query ? 'Nessun risultato.' :
        category === 'PIU_UTILIZZATI' ? 'I prompt usati compariranno qui.' :
        category === 'TUTTI' ? 'Aggiungi il tuo primo prompt.' : 'Aggiungi un prompt a questa sezione.';
      empty(list, message);
      return;
    }

    for (const prompt of prompts) {
      const card = document.createElement('div');
      card.className = 'prompt-card';
      card.innerHTML = `
        <div>
          <h2 class="prompt-title"></h2>
          <p class="card-text"></p>
          <div class="card-meta"></div>
        </div>
        <div class="card-actions">
          <button type="button" class="icon-btn btn-copy" title="Copia prompt" aria-label="Copia prompt">${PROMPTY_ICONS.copy}</button>
          <button type="button" class="icon-btn btn-edit" title="Modifica prompt" aria-label="Modifica prompt">${PROMPTY_ICONS.edit}</button>
          <button type="button" class="icon-btn btn-delete" title="Elimina prompt" aria-label="Elimina prompt">${PROMPTY_ICONS.trash}</button>
        </div>`;
      card.querySelector('.prompt-title').textContent = prompt.title;
      card.querySelector('.card-text').textContent = prompt.text;
      const meta = card.querySelector('.card-meta');
      if (category === 'TUTTI' || category === 'PIU_UTILIZZATI') {
        const label = document.createElement('span');
        label.textContent = sections.find(section => section.id === prompt.category)?.label ?? prompt.category;
        meta.append(label);
      }
      const count = usage[prompt.id]?.count ?? 0;
      if (count) {
        const badge = document.createElement('span');
        badge.className = 'badge-count';
        badge.textContent = `${count}×`;
        badge.title = 'Numero di utilizzi';
        meta.append(badge);
      }
      const copy = card.querySelector('.btn-copy');
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(prompt.text);
          status.textContent = '';
          copy.innerHTML = PROMPTY_ICONS.check;
          copy.classList.add('copied');
        } catch {
          status.textContent = 'Copia non riuscita. Riprova.';
          return;
        }
        try {
          const { usage_stats: stats = {} } = await chrome.storage.local.get('usage_stats');
          stats[prompt.id] = { count: (stats[prompt.id]?.count ?? 0) + 1, lastUsed: Date.now() };
          await chrome.storage.local.set({ usage_stats: stats });
          usage = stats;
          setTimeout(() => { if (card.isConnected) renderPrompts(); }, 600);
        } catch {
          status.textContent = 'Prompt copiato. Il conteggio non è stato aggiornato.';
        }
      });
      card.querySelector('.btn-edit').addEventListener('click', () => openEditor(prompt));
      card.querySelector('.btn-delete').addEventListener('click', () => deletePrompt(prompt));
      list.append(card);
    }
  }

  function openEditor(prompt) {
    editingId = prompt?.id ?? null;
    byId('editorTitle').textContent = prompt ? 'Modifica prompt' : 'Nuovo prompt';
    titleField.value = prompt?.title ?? '';
    categoryField.replaceChildren(...sections.map(section => new Option(section.label, section.id)));
    categoryField.value = prompt?.category ?? sections.find(section => section.id === category)?.id ?? sections[0]?.id;
    byId('keywordsDetails').open = false;
    keywordsField.value = prompt?.triggers?.join(', ') ?? '';
    textField.value = prompt?.text ?? '';
    editorStatus.textContent = '';
    editor.showModal();
  }

  async function deletePrompt(prompt) {
    if (!confirm(`Eliminare “${prompt.title}”?`)) return;
    try {
      const { prompts_vault: latest = DEFAULT_SYSTEM_PROMPTS } = await chrome.storage.local.get('prompts_vault');
      const updated = latest.filter(item => item.id !== prompt.id);
      await chrome.storage.local.set({ prompts_vault: updated });
      status.textContent = '';
      updatePrompts(updated);
    } catch {
      status.textContent = 'Eliminazione non riuscita. Riprova.';
    }
  }

  async function savePrompt() {
    if (saveButton.disabled) return;
    const title = titleField.value.trim();
    const text = textField.value;
    const value = categoryField.value;
    const triggers = keywordsField.value.split(',').map(word => word.trim().toLowerCase()).filter(Boolean);
    if (!title || !text.trim()) {
      editorStatus.textContent = 'Inserisci un titolo e il testo del prompt.';
      (title ? textField : titleField).focus();
      return;
    }

    saveButton.disabled = true;
    try {
      const { prompts_vault: latest = DEFAULT_SYSTEM_PROMPTS } = await chrome.storage.local.get('prompts_vault');
      const previous = latest.find(item => item.id === editingId);
      if (editingId && !previous) {
        editorStatus.textContent = 'Questo prompt è già stato eliminato.';
        return;
      }
      const icons = { 'ComfyUI & Image': 'image', 'Video AI': 'video', Email: 'mail', 'Coding & Architettura': 'code' };
      const icon = previous?.category === value ? previous.icon : icons[value] ?? 'bookmark';
      const prompt = { ...previous, id: previous?.id ?? `custom_${crypto.randomUUID()}`, title, category: value, icon, triggers, text };
      const updated = previous ? latest.map(item => item.id === editingId ? prompt : item) : [prompt, ...latest];
      await chrome.storage.local.set({ prompts_vault: updated });
      editor.close();
      search.value = '';
      status.textContent = '';
      const selected = category === 'PIU_UTILIZZATI' && !previous ? 'TUTTI' :
        category === 'TUTTI' || category === 'PIU_UTILIZZATI' ? category : value;
      updatePrompts(updated, selected);
      if (!previous) list.scrollTop = 0;
    } catch {
      editorStatus.textContent = 'Salvataggio non riuscito. Riprova.';
    } finally {
      saveButton.disabled = false;
    }
  }

  async function saveSection(event) {
    event.preventDefault();
    if (sectionSave.disabled) return;
    const label = sectionName.value.trim().replace(/\s+/g, ' ');
    if (!label) {
      sectionStatus.textContent = 'Scrivi un nome.';
      return;
    }

    sectionSave.disabled = true;
    try {
      const { prompt_sections: latest = [] } = await chrome.storage.local.get('prompt_sections');
      const labels = ['Tutti', 'Più usati', ...getPromptSections(latest, allPrompts).map(section => section.label)];
      if (labels.some(existing => existing.localeCompare(label, 'it', { sensitivity: 'base' }) === 0)) {
        sectionStatus.textContent = 'Esiste già una sezione con questo nome.';
        return;
      }
      const section = { id: `section_${crypto.randomUUID()}`, label };
      const updated = [...latest, section];
      await chrome.storage.local.set({ prompt_sections: updated });
      customSections = updated;
      sectionDialog.close();
      search.value = '';
      updatePrompts(allPrompts, section.id);
      categories.lastElementChild?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } catch {
      sectionStatus.textContent = 'Creazione non riuscita. Riprova.';
    } finally {
      sectionSave.disabled = false;
    }
  }

  async function refreshSites() {
    sites = await chrome.scripting.getRegisteredContentScripts();
    const active = sites.some(script => script.matches.includes(activeSite?.pattern));
    siteButton.disabled = !activeSite;
    siteButton.classList.toggle('site-active', active);
    siteButton.textContent = active ? 'Disattiva nei campi' : 'Attiva nei campi';
    siteList.replaceChildren();
    const otherSites = sites.filter(script => !script.matches.includes(activeSite?.pattern));
    if (!otherSites.length) empty(siteList, activeSite ? 'Nessun altro sito attivo.' : 'Nessun sito attivo.');
    for (const script of otherSites) {
      const pattern = script.matches[0];
      const row = document.createElement('div');
      row.className = 'site-item';
      const name = document.createElement('span');
      name.className = 'site-item-name';
      name.textContent = pattern.slice(0, -2);
      const button = document.createElement('button');
      button.className = 'secondary';
      button.textContent = 'Disattiva';
      button.addEventListener('click', () => changeSite(pattern, button));
      row.append(name, button);
      siteList.append(row);
    }
  }

  async function changeSite(pattern, button) {
    if (changingSite) return;
    changingSite = true;
    siteButton.disabled = true;
    button.disabled = true;
    status.textContent = '';
    try {
      if (sites.some(script => script.matches.includes(pattern))) {
        const result = await chrome.runtime.sendMessage({ action: 'disableSite', pattern });
        if (!result?.disabled) throw new Error('Site removal failed');
      } else {
        if (!await chrome.permissions.request({ origins: [pattern] })) {
          status.textContent = 'Il permesso per questo sito non è stato concesso.';
          return;
        }
        const result = await chrome.runtime.sendMessage({ action: 'enableSite', pattern, tabId: activeSite.tabId });
        if (!result?.enabled) throw new Error('Site registration failed');
        if (!result.injected) status.textContent = 'Per usare Prompty qui, aggiorna la pagina.';
      }
    } catch {
      status.textContent = 'Impossibile aggiornare l’inserimento su questo sito.';
    } finally {
      changingSite = false;
      button.disabled = false;
      await refreshSites().catch(() => { siteButton.disabled = !activeSite; });
    }
  }

  async function initSites() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = tab?.url ? new URL(tab.url) : null;
    if (url && ['https:', 'http:'].includes(url.protocol) && url.hostname !== 'chromewebstore.google.com' && !(url.hostname === 'chrome.google.com' && url.pathname.startsWith('/webstore'))) {
      activeSite = { tabId: tab.id, pattern: `${url.protocol}//${url.hostname}/*` };
    }
    if (activeSite) {
      const label = byId('currentDomainLabel');
      label.textContent = url.hostname;
      label.title = url.hostname;
      byId('currentSite').hidden = false;
    }
    await refreshSites();
  }

  siteButton.addEventListener('click', () => changeSite(activeSite.pattern, siteButton));
  manageSites.addEventListener('click', () => {
    const sitesView = byId('sitesView');
    const open = sitesView.hidden;
    sitesView.hidden = !open;
    byId('vaultView').hidden = open;
    addButton.hidden = open;
    manageSites.setAttribute('aria-pressed', open);
  });
  categories.addEventListener('wheel', event => {
    if (!event.shiftKey && Math.abs(event.deltaY) > Math.abs(event.deltaX)
        && categories.scrollWidth > categories.clientWidth) {
      event.preventDefault();
      const step = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? categories.clientWidth : 1;
      categories.scrollLeft += event.deltaY * step;
    }
  }, { passive: false });
  categories.addEventListener('click', event => {
    const chip = event.target.closest('.cat-chip');
    if (chip) selectCategory(chip.dataset.cat);
  });
  search.addEventListener('input', renderPrompts);
  addButton.disabled = true;
  addSection.disabled = true;
  addSection.addEventListener('click', () => {
    sectionName.value = '';
    sectionStatus.textContent = '';
    sectionDialog.showModal();
  });
  byId('btnCancelSection').addEventListener('click', () => { if (!sectionSave.disabled) sectionDialog.close(); });
  sectionDialog.addEventListener('cancel', event => { if (sectionSave.disabled) event.preventDefault(); });
  byId('sectionForm').addEventListener('submit', saveSection);
  addButton.addEventListener('click', () => openEditor());
  byId('btnCancelAdd').addEventListener('click', () => { if (!saveButton.disabled) editor.close(); });
  editor.addEventListener('cancel', event => { if (saveButton.disabled) event.preventDefault(); });
  byId('promptForm').addEventListener('submit', event => {
    event.preventDefault();
    savePrompt();
  });

  try {
    const { prompts_vault, usage_stats = {}, prompt_sections = [] } = await chrome.storage.local.get(['prompts_vault', 'usage_stats', 'prompt_sections']);
    allPrompts = prompts_vault ?? DEFAULT_SYSTEM_PROMPTS;
    if (prompts_vault === undefined) await chrome.storage.local.set({ prompts_vault: allPrompts });
    usage = usage_stats;
    customSections = prompt_sections;
    addButton.disabled = false;
    addSection.disabled = false;
    updatePrompts(allPrompts);
  } catch {
    status.textContent = 'Impossibile aprire la libreria. Riapri Prompty per riprovare.';
  }
  initSites().catch(() => { byId('currentSite').hidden = true; });
});
