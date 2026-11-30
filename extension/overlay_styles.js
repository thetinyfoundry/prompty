var PROMPTY_OVERLAY_CSS = `:host { all: initial; font-family: system-ui, sans-serif; }
.prompty-cloud-container {
  box-sizing: border-box;
  position: absolute;
  z-index: 2147483647;
  background: #18191c;
  border: 1px solid #34373e;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6), 0 0 1px rgba(255, 255, 255, 0.1);
  width: 480px;
  max-width: 92vw;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color: #f2f3f4;
  overflow: hidden;
  animation: prompty-fade-in 0.15s ease-out;
}

.prompty-cloud-container * {
  box-sizing: border-box;
}

@keyframes prompty-fade-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.prompty-cloud-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: #222428;
  border-bottom: 1px solid #292c31;
}

.prompty-cloud-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #b6ceef;
}

.prompty-cloud-hint {
  font-size: 11px;
  color: #b5bac3;
}

.prompty-list {
  list-style: none;
  margin: 0;
  padding: 6px;
  max-height: 290px;
  overflow-y: auto;
}

.prompty-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  margin-bottom: 4px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.12s ease;
  background: transparent;
  border: 1px solid transparent;
}

.prompty-item:hover, .prompty-item.selected {
  background: #292c31;
  border: 1px solid #34373e;
}

.prompty-item-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: #222428;
  border-radius: 6px;
  color: #b6ceef;
  flex-shrink: 0;
}

.prompty-item-content {
  flex: 1;
  min-width: 0;
}

.prompty-item-title {
  font-size: 13px;
  font-weight: 600;
  color: #f2f3f4;
  margin-bottom: 2px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.prompty-item-category {
  font-size: 9px;
  background: #34373e;
  color: #b5bac3;
  padding: 2px 6px;
  border-radius: 4px;
  text-transform: uppercase;
  font-weight: 600;
}

.prompty-item-desc {
  font-size: 11px;
  color: #b5bac3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
}

.icon-btn-copy {
  background: #222428;
  border: 1px solid #34373e;
  color: #b5bac3;
  border-radius: 6px;
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.12s;
}

.icon-btn-copy:hover {
  background: #b6ceef;
  color: #18191c;
  border-color: #b6ceef;
}

/* Badge galleggiante intelligente: posizionato sul BODY (fixed/absolute top level) per non subire MAI overflow:hidden di Claude o Perplexity */
.prompty-bubble-trigger {
  position: absolute;
  z-index: 2147483647;
  background: #222428;
  border: 1px solid #b6ceef;
  color: #b6ceef;
  padding: 4px 10px;
  border-radius: 14px;
  font-size: 11px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
  transition: transform 0.15s ease, background 0.15s ease;
  user-select: none;
}

.prompty-bubble-trigger:hover {
  background: #292c31;
  color: #ffffff;
  transform: translateY(-2px);
}

/* Schede Filtri Rapide nella Tendina (Cloud Chips) */
.prompty-cloud-chips {
  display: flex;
  gap: 6px;
  padding: 8px 12px;
  background: #18191c;
  border-bottom: 1px solid #292c31;
  overflow-x: auto;
  scrollbar-width: none;
}

.prompty-cloud-chips::-webkit-scrollbar {
  display: none;
}

.cloud-chip {
  background: #222428;
  color: #b5bac3;
  border: 1px solid #292c31;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}

.cloud-chip:hover {
  background: #292c31;
  color: #f2f3f4;
  border-color: #34373e;
}

.cloud-chip.active {
  background: #b6ceef;
  color: #18191c;
  border-color: #b6ceef;
  font-weight: 700;
}


.prompty-item-title { gap: 8px; overflow-wrap: anywhere; }
`;
