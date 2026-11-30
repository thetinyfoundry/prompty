// Selettore di prompt nei campi di testo dei siti autorizzati.
(function() {
  if (globalThis.promptyIntegration) return;
  globalThis.promptyIntegration = true;

  let activeCloud = null;
  let currentTargetInput = null;
  let activeCategoryInCloud = 'TUTTI';

  const pattern = location.protocol + '//' + location.hostname + '/*';
  const host = document.createElement('div');
  host.setAttribute('data-prompty-overlay', '');
  const shadow = host.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(PROMPTY_OVERLAY_CSS);
  shadow.adoptedStyleSheets = [sheet];
  let listeners;
  let inserting = false;

  // Rilevamento del Contesto della Pagina (Immagine/Video vs Coding vs Chat)
  function detectContext(inputEl) {
    const pageTitle = document.title.toLowerCase();
    const url = window.location.href.toLowerCase();
    const placeholder = (inputEl.placeholder || '').toLowerCase();
    const combined = `${pageTitle} ${url} ${placeholder}`;

    if (combined.includes('comfy') || combined.includes('midjourney') || combined.includes('image') || combined.includes('flux') || combined.includes('kling') || combined.includes('video')) {
      return 'IMAGE_VIDEO';
    }
    if (combined.includes('code') || combined.includes('cursor') || combined.includes('developer') || combined.includes('replit') || combined.includes('v0')) {
      return 'CODING';
    }
    return 'GENERAL_CHAT';
  }

  function getPromptsList(inputEl, callback) {
    chrome.storage.local.get(['prompts_vault', 'usage_stats', 'prompt_sections'], (res) => {
      let prompts = res.prompts_vault ?? DEFAULT_SYSTEM_PROMPTS;
      const sections = getPromptSections(res.prompt_sections ?? [], prompts);
      const stats = res.usage_stats || {};
      const context = detectContext(inputEl);

      const now = Date.now();
      prompts = prompts.map(p => {
        const pStat = stats[p.id] || { count: 0, lastUsed: 0 };
        const hoursAgo = (now - pStat.lastUsed) / (1000 * 3600);
        let recencyMultiplier = 1;
        if (hoursAgo < 24) recencyMultiplier = 3;
        else if (hoursAgo < 72) recencyMultiplier = 2;
        else if (hoursAgo < 168) recencyMultiplier = 1.5;

        let contextMultiplier = 1;
        if (context === 'IMAGE_VIDEO' && (p.category.includes('Image') || p.category.includes('Video') || p.category.includes('Comfy'))) {
          contextMultiplier = 3.5;
        } else if (context === 'CODING' && p.category.includes('Coding')) {
          contextMultiplier = 3.0;
        }

        return {
          ...p,
          usageCount: pStat.count,
          lastUsed: pStat.lastUsed,
          frecencyScore: ((pStat.count + 1) * recencyMultiplier * contextMultiplier)
        };
      });

      // Ordina i prompt per rilevanza e frequenza d'uso reale
      prompts.sort((a, b) => (b.frecencyScore || 0) - (a.frecencyScore || 0));

      callback(prompts, sections);
    });
  }

  function recordPromptUsage(promptId) {
    chrome.storage.local.get(['usage_stats'], (res) => {
      const stats = res.usage_stats || {};
      const current = stats[promptId] || { count: 0, lastUsed: 0 };
      stats[promptId] = {
        count: current.count + 1,
        lastUsed: Date.now()
      };
      chrome.storage.local.set({ usage_stats: stats });
    });
  }

  function getInputValue(el) {
    if (!el) return '';
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      return el.value;
    }
    return el.innerText || el.textContent || '';
  }

  function setInputValue(el, text) {
    if (!el) return;
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      el.value = text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      document.execCommand('selectAll', false, null);
      document.execCommand('insertText', false, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function closeCloud() {
    if (activeCloud) {
      activeCloud.remove();
      activeCloud = null;
    }
  }

  // TRASFERISCE ED INCOLLA SUBITO IL PROMPT NEL BOX ATTIVO + COPIA NEGLI APPUNTI
  function transferAndInjectPrompt(promptObj) {
    if (!promptObj || !isAITextBox(currentTargetInput)) return;
    inserting = true;
    try {
      setInputValue(currentTargetInput, promptObj.text);
    } finally {
      inserting = false;
    }
    navigator.clipboard?.writeText(promptObj.text).catch(() => {});
    recordPromptUsage(promptObj.id);
    closeCloud();
  }

  function renderCloudItems(cloudEl, allPromptsList, sections) {
    const listEl = cloudEl.querySelector('.prompty-list');
    if (!listEl) return;

    let filtered = allPromptsList;
    if (activeCategoryInCloud === 'PIU_UTILIZZATI') {
      filtered = allPromptsList.filter(p => p.usageCount > 0).sort((a, b) => b.usageCount - a.usageCount);
      if (filtered.length === 0) {
        listEl.innerHTML = `
          <div style="text-align: center; color: #6c7086; padding: 34px 14px; font-size: 12px; line-height: 1.6;">
            ✦ Nessun prompt usato frequentemente ancora.<br>
            <span style="color: #89b4fa; font-size: 11px;">Clicca sulla scheda "Tutti" o sulle categorie per iniziare!</span>
          </div>
        `;
        return;
      }
    } else if (activeCategoryInCloud !== 'TUTTI') {
      filtered = allPromptsList.filter(p => p.category === activeCategoryInCloud);
    }

    listEl.replaceChildren();
    for (const prompt of filtered) {
      const item = document.createElement('li');
      item.className = 'prompty-item';
      item.innerHTML = `
        <div class="prompty-item-icon">
          ${PROMPTY_ICONS[prompt.icon] || PROMPTY_ICONS.bookmark}
        </div>
        <div class="prompty-item-content">
          <div class="prompty-item-title">
            <span class="prompty-title"></span>
            <div style="display: flex; gap: 6px; align-items: center;">
              ${prompt.usageCount > 0 ? `<span style="font-size: 9px; color: #a6e3a1; background: rgba(166,227,161,0.12); padding: 2px 6px; border-radius: 4px; font-weight: 600;">${Number(prompt.usageCount)}×</span>` : ''}
              <span class="prompty-item-category"></span>
            </div>
          </div>
          <div class="prompty-item-desc"></div>
        </div>
        <button type="button" class="icon-btn-copy" title="Copia e inserisci il prompt" aria-label="Copia e inserisci il prompt">
          ${PROMPTY_ICONS.copy}
        </button>
      `;
      item.querySelector('.prompty-title').textContent = prompt.title;
      item.querySelector('.prompty-item-category').textContent = sections.find(section => section.id === prompt.category)?.label ?? prompt.category;
      item.querySelector('.prompty-item-desc').textContent = prompt.text;
      item.addEventListener('click', () => transferAndInjectPrompt(prompt));
      listEl.append(item);
    }
  }

  // POSIZIONAMENTO REATTIVO E ANTI-SBORDAMENTO DINAMICO
  function repositionCloud(cloud, inputEl) {
    if (!cloud || !inputEl) return;

    const rect = inputEl.getBoundingClientRect();
    const viewWidth = window.innerWidth;
    const viewHeight = window.innerHeight;

    // Larghezza responsiva con margini
    const maxCloudWidth = Math.min(480, viewWidth - 24);
    cloud.style.width = `${maxCloudWidth}px`;

    // 1. Posizionamento Orizzontale con Margini di Sicurezza
    let leftPos = rect.left;
    if (leftPos + maxCloudWidth > viewWidth - 12) {
      leftPos = viewWidth - maxCloudWidth - 12;
    }
    if (leftPos < 12) {
      leftPos = 12;
    }

    // 2. Posizionamento Verticale Intelligente (Misura l'altezza reale DOPO il rendering dei dati)
    const listEl = cloud.querySelector('.prompty-list');
    // Ripristina l'altezza naturale della lista prima di misurare
    if (listEl) listEl.style.maxHeight = '280px';
    
    let cloudHeight = cloud.offsetHeight || 340;
    const spaceAbove = rect.top - 12;
    const spaceBelow = viewHeight - rect.bottom - 12;

    let topPos;

    // Se c'è spazio sufficiente sopra il box -> Mettila SOPRA
    if (spaceAbove >= cloudHeight + 8) {
      topPos = rect.top - cloudHeight - 8;
    } else if (spaceBelow >= cloudHeight + 8) {
      // Altrimenti se c'è spazio sotto il box -> Mettila SOTTO
      topPos = rect.bottom + 8;
    } else {
      // Se non ci sta né sopra né sotto per intero:
      // Scegli il lato con più spazio disponibile e adatta dinamicamente l'altezza della lista
      if (spaceAbove >= spaceBelow) {
        const availableHeight = Math.max(160, spaceAbove - 8);
        if (listEl) {
          listEl.style.maxHeight = `${Math.max(100, availableHeight - 95)}px`;
        }
        cloudHeight = cloud.offsetHeight;
        topPos = Math.max(10, rect.top - cloudHeight - 8);
      } else {
        const availableHeight = Math.max(160, spaceBelow - 8);
        if (listEl) {
          listEl.style.maxHeight = `${Math.max(100, availableHeight - 95)}px`;
        }
        topPos = rect.bottom + 8;
      }
    }

    // CLAMPING RIGOROSO FINALE: Non deve MAI uscire dai bordi visibili dello schermo
    const finalHeight = cloud.offsetHeight;
    if (topPos + finalHeight > viewHeight - 8) {
      topPos = Math.max(8, viewHeight - finalHeight - 8);
    }
    if (topPos < 8) {
      topPos = 8;
    }

    cloud.style.left = `${window.scrollX + leftPos}px`;
    cloud.style.top = `${window.scrollY + topPos}px`;
    cloud.style.visibility = 'visible';
  }

  function showCloud(inputEl) {
    closeCloud();
    currentTargetInput = inputEl;

    const cloud = document.createElement('div');
    cloud.className = 'prompty-cloud-container';
    cloud.style.visibility = 'hidden';
    cloud.style.top = '0px';
    cloud.style.left = '0px';

    // Evita che il click dentro la nuvoletta si propaghi chiudendola
    cloud.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
    cloud.addEventListener('mousedown', (e) => { e.stopPropagation(); });

    cloud.innerHTML = `
      <div class="prompty-cloud-header">
        <div class="prompty-cloud-brand">
          ${PROMPTY_ICONS.sparkles}
          <span>Prompty</span>
        </div>
        <span class="prompty-cloud-hint">Clicca o premi Copia per inserire nel box</span>
      </div>

      <div class="prompty-cloud-chips" aria-label="Sezioni"></div>

      <ul class="prompty-list"></ul>
    `;

    shadow.append(cloud);
    activeCloud = cloud;

    getPromptsList(inputEl, (allList, sections) => {
      if (activeCloud !== cloud) return;
      const filters = [
        { id: 'TUTTI', label: 'Tutti' },
        { id: 'PIU_UTILIZZATI', label: 'Più usati' },
        ...sections
      ];
      if (!filters.some(filter => filter.id === activeCategoryInCloud)) activeCategoryInCloud = 'TUTTI';
      const chips = cloud.querySelector('.prompty-cloud-chips');
      for (const filter of filters) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'cloud-chip';
        chip.classList.toggle('active', filter.id === activeCategoryInCloud);
        chip.dataset.cat = filter.id;
        chip.textContent = filter.label;
        chips.append(chip);
      }
      renderCloudItems(cloud, allList, sections);
      repositionCloud(cloud, inputEl);

      // Eventi click sulle schede filtri interne alla tendina
      cloud.querySelectorAll('.cloud-chip').forEach(chip => {
        chip.addEventListener('click', (e) => {
          e.stopPropagation();
          cloud.querySelectorAll('.cloud-chip').forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
          activeCategoryInCloud = chip.dataset.cat;
          renderCloudItems(cloud, allList, sections);
          repositionCloud(cloud, inputEl);
        });
      });
    });
  }

  function getSingleBubble() {
    let b = shadow.querySelector('.prompty-bubble-trigger');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button';
      b.className = 'prompty-bubble-trigger';
      b.innerHTML = `${PROMPTY_ICONS.sparkles} Prompty`;
      b.title = 'Apri tutti i prompt';
      b.style.display = 'none';

      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
      b.addEventListener('mousedown', (e) => { e.stopPropagation(); });

      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (currentTargetInput) {
          if (activeCloud) {
            closeCloud();
          } else {
            showCloud(currentTargetInput);
          }
        }
      });

      shadow.append(b);
    }
    return b;
  }

  function isAITextBox(el) {
    if (!el || !document.body.contains(el)) return false;
    return !el.disabled && !el.readOnly &&
      (el.tagName === 'TEXTAREA' || el.isContentEditable);
  }

  function positionBubbleOn(el) {
    if (!isAITextBox(el)) {
      const b = shadow.querySelector('.prompty-bubble-trigger');
      if (b) b.style.display = 'none';
      return;
    }

    currentTargetInput = el;
    const bubble = getSingleBubble();
    const rect = el.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0 || rect.bottom < 0 || rect.top > window.innerHeight) {
      bubble.style.display = 'none';
      return;
    }

    bubble.style.display = 'flex';
    
    let targetLeft = rect.right - 95;
    if (targetLeft < 10) targetLeft = 10;
    if (targetLeft + 90 > window.innerWidth - 10) {
      targetLeft = window.innerWidth - 100;
    }

    let targetTop = rect.top - 28;
    if (targetTop < 5) {
      targetTop = rect.bottom + 6;
    }

    bubble.style.top = `${window.scrollY + targetTop}px`;
    bubble.style.left = `${window.scrollX + targetLeft}px`;
  }

  function handleInput(e) {
    const inputEl = e.target;
    if (!isAITextBox(inputEl)) return;

    const text = getInputValue(inputEl).toLowerCase().trim();
    if (text.length < 2) {
      closeCloud();
      return;
    }

    getPromptsList(inputEl, (prompts) => {
      if (!listeners || currentTargetInput !== inputEl || getInputValue(inputEl).toLowerCase().trim() !== text) return;
      const matches = prompts.filter(p => {
        const hasTrigger = p.triggers && p.triggers.some(trig => text.includes(trig));
        const titleMatch = p.title.toLowerCase().includes(text);
        return hasTrigger || titleMatch;
      });

      if (matches.length > 0) {
        showCloud(inputEl);
      } else if (text.length < 4) {
        closeCloud();
      }
    });
  }

  function initListeners() {
    if (listeners) return;
    listeners = new AbortController();
    const { signal } = listeners;
    document.body.append(host);
    if (isAITextBox(document.activeElement)) positionBubbleOn(document.activeElement);
    // 1. All'attivazione del focus in una casella di testo AI -> Posiziona la pillola
    document.addEventListener('focusin', (e) => {
      if (isAITextBox(e.target)) {
        positionBubbleOn(e.target);
      }
    }, { capture: true, signal });

    // 2. CHIUSURA IMMEDIATA AL CLICK IN QUALSIASI PUNTO DELLO SCHERMO
    function handleGlobalDismiss(e) {
      if (!activeCloud) return;

      if (e.composedPath().includes(host)) return;
      closeCloud();
    }

    // Ascolto a livello window in capture phase (intercetta prima di qualsiasi script della pagina)
    window.addEventListener('pointerdown', handleGlobalDismiss, { capture: true, signal });
    window.addEventListener('mousedown', handleGlobalDismiss, { capture: true, signal });
    window.addEventListener('touchstart', handleGlobalDismiss, { capture: true, passive: true, signal });

    document.addEventListener('input', (e) => {
      if (isAITextBox(e.target)) {
        positionBubbleOn(e.target);
        if (!inserting) handleInput(e);
      }
    }, { capture: true, signal });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCloud();
        const bubble = shadow.querySelector('.prompty-bubble-trigger');
        if (bubble) bubble.style.display = 'none';
      }
    }, { signal });

    window.addEventListener('scroll', () => {
      if (currentTargetInput) {
        positionBubbleOn(currentTargetInput);
        if (activeCloud) repositionCloud(activeCloud, currentTargetInput);
      }
    }, { passive: true, signal });

    window.addEventListener('resize', () => {
      if (currentTargetInput) {
        positionBubbleOn(currentTargetInput);
        if (activeCloud) repositionCloud(activeCloud, currentTargetInput);
      }
    }, { passive: true, signal });
  }

  chrome.storage.onChanged.addListener(({ site_integration_change: change }, area) => {
    if (area !== 'local' || change?.newValue?.pattern !== pattern) return;
    if (change.newValue.enabled) {
      initListeners();
    } else {
      listeners?.abort();
      listeners = null;
      currentTargetInput = null;
      closeCloud();
      shadow.querySelector('.prompty-bubble-trigger')?.remove();
      host.remove();
    }
  });

  initListeners();
})();
