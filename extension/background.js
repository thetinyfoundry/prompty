const SCRIPT_FILES = ['icons.js', 'default_prompts.js', 'categories.js', 'overlay_styles.js', 'content.js'];

function idFor(pattern) {
  return `site-${btoa(pattern).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}

async function disableSite(pattern) {
  const id = idFor(pattern);
  const scripts = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });
  if (scripts.length) await chrome.scripting.unregisterContentScripts({ ids: [id] });
  await chrome.storage.local.set({ site_integration_change: { pattern, enabled: false, at: Date.now() } });
  await chrome.permissions.remove({ origins: [pattern] });
}

async function enableSite(pattern, tabId) {
  if (!await chrome.permissions.contains({ origins: [pattern] })) return { enabled: false };
  const id = idFor(pattern);
  const scripts = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });
  if (!scripts.length) {
    await chrome.scripting.registerContentScripts([{ id, matches: [pattern], js: SCRIPT_FILES, runAt: 'document_idle' }]);
  }
  await chrome.storage.local.set({ site_integration_change: { pattern, enabled: true, at: Date.now() } });

  try {
    const tab = await chrome.tabs.get(tabId);
    const url = new URL(tab.url);
    if (`${url.protocol}//${url.hostname}/*` !== pattern) return { enabled: true, injected: false };
    await chrome.scripting.executeScript({ target: { tabId }, files: SCRIPT_FILES });
    return { enabled: true, injected: true };
  } catch {
    return { enabled: true, injected: false };
  }
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.url !== chrome.runtime.getURL('popup.html')) return;
  if (message.action === 'enableSite') {
    enableSite(message.pattern, message.tabId).then(reply, () => reply({ enabled: false }));
    return true;
  }
  if (message.action === 'disableSite') {
    disableSite(message.pattern).then(() => reply({ disabled: true }), () => reply({ disabled: false }));
    return true;
  }
});

chrome.permissions.onRemoved.addListener(async () => {
  const scripts = await chrome.scripting.getRegisteredContentScripts();
  for (const script of scripts) {
    const pattern = script.matches[0];
    if (!await chrome.permissions.contains({ origins: [pattern] })) {
      await disableSite(pattern).catch(console.error);
    }
  }
});
