import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource-variable/noto-sans/wght.css";
import "./style.css";
import { zh, ui } from "./i18n.js";

const root = document.documentElement;
const themeBtn = document.getElementById("theme-toggle");
const langBtn = document.getElementById("lang-toggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');
const systemLight = window.matchMedia("(prefers-color-scheme: light)");

const defaultEn = new Map();
document.querySelectorAll("[data-i18n]").forEach((el) => {
  defaultEn.set(el, el.textContent);
});

const state = {
  activeSession: "local-main", // "local-main" | "remote-bench" | "forked-bench"
  hasForked: false,
  mode: "confirm", // "auto" | "confirm" | "full"
  confirmDecision: "pending", // "pending" | "denied" | "once" | "always"
  browserOpen: true,
  takeover: false,
  pageAttached: false,
  epoch: 12,
  mobileTab: "chat", // "sessions" | "chat" | "browser"
};

function currentLang() {
  return root.lang === "zh-CN" ? "zh-CN" : "en";
}

function t() {
  return ui[currentLang()];
}

/* ---------- theme ---------- */
function storedTheme() {
  try {
    const val = localStorage.getItem("dl-theme");
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

function paintTheme(theme) {
  root.dataset.theme = theme;
  if (themeMeta) themeMeta.content = theme === "light" ? "#f6f5f1" : "#0e1013";
  syncThemeAria();
}

function syncThemeAria() {
  const dict = t();
  const isLight = root.dataset.theme === "light";
  themeBtn.setAttribute("aria-label", isLight ? dict.themeToDark : dict.themeToLight);
}

themeBtn.addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  try {
    localStorage.setItem("dl-theme", next);
  } catch {}
  paintTheme(next);
});

systemLight.addEventListener("change", (ev) => {
  if (!storedTheme()) paintTheme(ev.matches ? "light" : "dark");
});

/* ---------- i18n ---------- */
function applyLang(lang) {
  root.lang = lang;
  const dict = ui[lang];
  document.title = dict.pageTitle;
  langBtn.textContent = dict.langToggle;
  langBtn.setAttribute("aria-label", dict.langAria);

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (lang === "zh-CN" && key in zh) {
      el.textContent = zh[key];
    } else if (defaultEn.has(el)) {
      el.textContent = defaultEn.get(el);
    }
  });

  syncThemeAria();
  renderWorkbench();
}

langBtn.addEventListener("click", () => {
  const next = currentLang() === "zh-CN" ? "en" : "zh-CN";
  try {
    localStorage.setItem("dl-lang", next);
  } catch {}
  applyLang(next);
});

/* ---------- copy buttons ---------- */
document.querySelectorAll("[data-copy-target]").forEach((btn) => {
  let timer = null;
  btn.addEventListener("click", async () => {
    const target = document.getElementById(btn.dataset.copyTarget);
    if (!target) return;
    const text = target.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {}
      document.body.removeChild(ta);
    }
    btn.textContent = t().copied;
    btn.classList.add("is-copied");
    clearTimeout(timer);
    timer = setTimeout(() => {
      btn.textContent = t().copy;
      btn.classList.remove("is-copied");
    }, 1600);
  });
});

/* ---------- interactive workbench ---------- */
const wbRoot = document.getElementById("wb-root");
const wbHeaderSession = document.getElementById("wb-header-session");
const wbLocalDeviceLabel = document.getElementById("wb-local-device-label");
const wbLocalSessions = document.getElementById("wb-local-sessions");
const wbRemoteSessions = document.getElementById("wb-remote-sessions");
const wbStream = document.getElementById("wb-stream");
const wbChips = document.getElementById("wb-composer-chips");
const wbInputText = document.getElementById("wb-input-text");
const wbBrowserToggle = document.getElementById("wb-browser-toggle");
const wbBrowserReload = document.getElementById("wb-browser-reload");
const wbAttachPage = document.getElementById("wb-attach-page");
const wbTakeoverBar = document.getElementById("wb-takeover-bar");
const wbTakeoverText = document.getElementById("wb-takeover-text");
const wbTakeoverBtn = document.getElementById("wb-takeover-btn");
const wbTakeoverIconUse = document.querySelector("#wb-takeover-icon use");
const wbPageEpoch = document.getElementById("wb-page-epoch");

const modeButtons = [
  document.getElementById("wb-mode-auto"),
  document.getElementById("wb-mode-confirm"),
  document.getElementById("wb-mode-full"),
];

const mobileTabButtons = Array.from(document.querySelectorAll("[data-wb-tab]"));

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#${id}`);
  svg.appendChild(use);
  return svg;
}

function renderSidebar() {
  const dict = t();
  wbLocalDeviceLabel.textContent = dict.localDevice;

  wbLocalSessions.innerHTML = "";
  const localItems = [
    {
      id: "local-main",
      title: dict.sessionLocalTitle,
      meta: dict.sessionLocalMeta,
      forked: false,
    },
  ];
  if (state.hasForked) {
    localItems.push({
      id: "forked-bench",
      title: dict.sessionForkedTitle,
      meta: dict.sessionForkedMeta,
      forked: true,
    });
  }

  for (const item of localItems) {
    const li = el("li");
    const btn = el("button", "wb__session-btn");
    btn.type = "button";
    btn.id = item.id === "local-main" ? "wb-session-local" : "wb-session-forked";
    btn.setAttribute("aria-current", state.activeSession === item.id ? "true" : "false");
    btn.appendChild(el("span", "wb__session-title", item.title));
    const meta = el("span", "wb__session-meta mono", item.meta);
    btn.appendChild(meta);
    btn.addEventListener("click", () => {
      state.activeSession = item.id;
      state.mobileTab = "chat";
      renderWorkbench();
    });
    li.appendChild(btn);
    wbLocalSessions.appendChild(li);
  }

  wbRemoteSessions.innerHTML = "";
  const li = el("li");
  const rBtn = el("button", "wb__session-btn");
  rBtn.type = "button";
  rBtn.id = "wb-session-remote";
  rBtn.setAttribute("aria-current", state.activeSession === "remote-bench" ? "true" : "false");
  rBtn.appendChild(el("span", "wb__session-title", dict.sessionRemoteTitle));
  rBtn.appendChild(el("span", "wb__session-meta mono", dict.sessionRemoteMeta));
  rBtn.addEventListener("click", () => {
    state.activeSession = "remote-bench";
    state.mobileTab = "chat";
    renderWorkbench();
  });
  li.appendChild(rBtn);
  wbRemoteSessions.appendChild(li);
}

function buildUserMessage(text) {
  const row = el("div", "wb__msg wb__msg--user");
  const avatar = el("div", "wb__avatar wb__avatar--user");
  avatar.appendChild(icon("i-avatar-kite"));
  const body = el("div", "wb__msg-body", text);
  row.append(avatar, body);
  return row;
}

function buildAgentFrame() {
  const row = el("div", "wb__msg wb__msg--agent");
  const avatar = el("div", "wb__avatar wb__avatar--agent");
  avatar.appendChild(icon("i-avatar-orbit"));
  const col = el("div", "wb__msg-col");
  row.append(avatar, col);
  return { row, col };
}

function buildTerminalStep(command, statusClass, badgeText, outputText, iconId) {
  const box = el("div", `wb__cmd ${statusClass || ""}`);
  const head = el("div", "wb__cmd-head");
  const left = el("span", "wb__cmd-line mono");
  left.append(icon("i-terminal"), document.createTextNode(command));
  const badge = el("span", "wb__cmd-badge mono");
  if (iconId) badge.appendChild(icon(iconId));
  badge.appendChild(document.createTextNode(badgeText));
  head.append(left, badge);
  box.appendChild(head);
  if (outputText) {
    const pre = el("pre", "wb__cmd-out mono");
    pre.textContent = outputText;
    box.appendChild(pre);
  }
  return box;
}

function renderLocalMainStream() {
  const dict = t();
  wbHeaderSession.textContent = dict.sessionLocalTitle;

  wbStream.appendChild(buildUserMessage(dict.userPrompt));

  const { row, col } = buildAgentFrame();
  col.appendChild(
    buildTerminalStep(
      "cargo check --workspace --target wasm32-unknown-unknown",
      "wb__cmd--ok",
      dict.safeCmdBadge,
      dict.safeCmdOut,
      "i-check"
    )
  );
  col.appendChild(el("p", "wb__agent-text", dict.assistantIntro));

  const riskyCmd = "git push --force-with-lease origin dl-next";

  if (state.mode === "auto") {
    const rejected = el("div", "wb__notice wb__notice--blocked");
    const rHead = el("div", "wb__notice-head");
    rHead.append(icon("i-mode-auto"), el("strong", "", dict.autoRejectedTitle));
    rejected.append(
      rHead,
      el("code", "wb__notice-cmd mono", riskyCmd),
      el("p", "wb__notice-body", dict.autoRejectedBody)
    );
    col.appendChild(rejected);
  } else if (state.mode === "confirm") {
    if (state.confirmDecision === "pending") {
      const card = el("div", "wb__review-card");
      card.id = "wb-confirm-card";
      const cHead = el("div", "wb__review-head");
      cHead.append(icon("i-mode-confirm"), el("strong", "", dict.confirmCardTitle));
      card.append(
        cHead,
        el("pre", "wb__review-cmd mono", riskyCmd),
        el("p", "wb__review-meta mono", dict.confirmWorkdir)
      );
      const actions = el("div", "wb__review-actions");

      const denyBtn = el("button", "wb__act-btn wb__act-btn--deny", dict.confirmDeny);
      denyBtn.type = "button";
      denyBtn.id = "wb-cmd-deny";
      denyBtn.addEventListener("click", () => {
        state.confirmDecision = "denied";
        renderStream();
      });

      const onceBtn = el("button", "wb__act-btn wb__act-btn--primary", dict.confirmOnce);
      onceBtn.type = "button";
      onceBtn.id = "wb-cmd-once";
      onceBtn.addEventListener("click", () => {
        state.confirmDecision = "once";
        renderStream();
      });

      const alwaysBtn = el("button", "wb__act-btn", dict.confirmAlways);
      alwaysBtn.type = "button";
      alwaysBtn.id = "wb-cmd-always";
      alwaysBtn.addEventListener("click", () => {
        state.confirmDecision = "always";
        renderStream();
      });

      actions.append(denyBtn, onceBtn, alwaysBtn);
      card.appendChild(actions);
      col.appendChild(card);
    } else if (state.confirmDecision === "denied") {
      const blocked = el("div", "wb__notice wb__notice--blocked");
      const bHead = el("div", "wb__notice-head");
      bHead.append(icon("i-x"), el("strong", "", dict.confirmDeniedTitle));
      blocked.append(
        bHead,
        el("code", "wb__notice-cmd mono", riskyCmd),
        el("p", "wb__notice-body", dict.confirmDeniedBody)
      );
      const resetBtn = el("button", "wb__inline-reset mono", dict.resetConfirm);
      resetBtn.type = "button";
      resetBtn.addEventListener("click", () => {
        state.confirmDecision = "pending";
        renderStream();
      });
      blocked.appendChild(resetBtn);
      col.appendChild(blocked);
    } else {
      const badge =
        state.confirmDecision === "always" ? dict.confirmAlwaysBadge : dict.confirmOnceBadge;
      col.appendChild(
        buildTerminalStep(riskyCmd, "wb__cmd--ok", badge, dict.confirmOnceOut, "i-check")
      );
      const resetBtn = el("button", "wb__inline-reset mono", dict.resetConfirm);
      resetBtn.type = "button";
      resetBtn.addEventListener("click", () => {
        state.confirmDecision = "pending";
        renderStream();
      });
      col.appendChild(resetBtn);
    }
  } else {
    col.appendChild(
      buildTerminalStep(riskyCmd, "wb__cmd--full", dict.fullBadge, dict.fullOut, "i-mode-full")
    );
  }

  wbStream.appendChild(row);
}

function renderRemoteStream(isForkedView) {
  const dict = t();
  wbHeaderSession.textContent = isForkedView ? dict.sessionForkedTitle : dict.sessionRemoteTitle;

  const banner = el("div", isForkedView ? "wb__banner wb__banner--forked" : "wb__banner");
  const bTop = el("div", "wb__banner-top");
  bTop.append(icon("i-fork"), el("p", "", isForkedView ? dict.forkedBanner : dict.remoteBanner));
  banner.appendChild(bTop);

  if (!isForkedView) {
    const forkBtn = el("button", "btn btn--primary btn--sm", dict.remoteForkBtn);
    forkBtn.type = "button";
    forkBtn.id = "wb-fork-btn";
    forkBtn.addEventListener("click", () => {
      state.hasForked = true;
      state.activeSession = "forked-bench";
      renderWorkbench();
    });
    banner.appendChild(forkBtn);
  }

  wbStream.appendChild(banner);
  wbStream.appendChild(buildUserMessage(dict.remoteUserMsg));

  const { row, col } = buildAgentFrame();
  col.appendChild(el("p", "wb__agent-text", dict.remoteAgentMsg));
  col.appendChild(
    buildTerminalStep(
      "cargo test -p dl-backend -- --ignored",
      "wb__cmd--ok",
      "Arch-Workstation · TurnKey::Inherited",
      "test result: ok. 3 passed; 0 failed; regression.log attached",
      "i-check"
    )
  );
  wbStream.appendChild(row);
}

function renderStream() {
  wbStream.innerHTML = "";
  if (state.activeSession === "local-main") {
    renderLocalMainStream();
  } else if (state.activeSession === "remote-bench") {
    renderRemoteStream(false);
  } else {
    renderRemoteStream(true);
  }
}

function renderComposer() {
  const dict = t();
  wbInputText.textContent = dict.inputPlaceholder;
  wbChips.innerHTML = "";
  if (state.pageAttached) {
    const chip = el("span", "wb__chip mono");
    chip.id = "wb-attached-chip";
    chip.append(icon("i-paperclip"), document.createTextNode(dict.chipPage));
    const close = el("button", "wb__chip-close");
    close.type = "button";
    close.setAttribute("aria-label", dict.chipRemoveAria);
    close.appendChild(icon("i-x"));
    close.addEventListener("click", () => {
      state.pageAttached = false;
      renderComposer();
    });
    chip.appendChild(close);
    wbChips.appendChild(chip);
  }

  for (const btn of modeButtons) {
    const active = btn.dataset.mode === state.mode;
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
}

function renderBrowser() {
  const dict = t();
  wbRoot.dataset.browserOpen = state.browserOpen ? "true" : "false";
  wbBrowserToggle.setAttribute("aria-pressed", state.browserOpen ? "true" : "false");
  wbTakeoverBar.dataset.state = state.takeover ? "human" : "agent";
  wbTakeoverIconUse.setAttribute("href", state.takeover ? "#i-hand" : "#i-mode-auto");
  wbTakeoverText.textContent = state.takeover ? dict.takeoverHumanText : dict.takeoverAgentText;
  wbTakeoverBtn.textContent = state.takeover ? dict.takeoverHumanBtn : dict.takeoverAgentBtn;
  wbPageEpoch.textContent = `epoch #${state.epoch}`;
}

function renderMobileTabs() {
  wbRoot.dataset.mobileView = state.mobileTab;
  for (const btn of mobileTabButtons) {
    btn.setAttribute("aria-selected", btn.dataset.wbTab === state.mobileTab ? "true" : "false");
  }
}

function renderWorkbench() {
  renderMobileTabs();
  renderSidebar();
  renderStream();
  renderComposer();
  renderBrowser();
}

for (const btn of modeButtons) {
  btn.addEventListener("click", () => {
    state.mode = btn.dataset.mode;
    if (state.mode === "confirm") state.confirmDecision = "pending";
    if (state.activeSession !== "local-main") state.activeSession = "local-main";
    renderWorkbench();
  });
}

wbBrowserToggle.addEventListener("click", () => {
  state.browserOpen = !state.browserOpen;
  if (state.browserOpen) state.mobileTab = "browser";
  else if (state.mobileTab === "browser") state.mobileTab = "chat";
  renderWorkbench();
});

wbBrowserReload.addEventListener("click", () => {
  state.epoch += 1;
  renderBrowser();
});

wbTakeoverBtn.addEventListener("click", () => {
  state.takeover = !state.takeover;
  state.epoch += 1;
  renderBrowser();
});

wbAttachPage.addEventListener("click", () => {
  state.pageAttached = true;
  if (window.matchMedia("(max-width: 859px)").matches) {
    state.mobileTab = "chat";
    renderMobileTabs();
  }
  renderComposer();
});

for (const btn of mobileTabButtons) {
  btn.addEventListener("click", () => {
    state.mobileTab = btn.dataset.wbTab;
    renderMobileTabs();
  });
}

/* ---------- init ---------- */
paintTheme(root.dataset.theme === "light" ? "light" : "dark");
applyLang(currentLang());
