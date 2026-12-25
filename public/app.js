'use strict';

const M = window.ShelfMotion;

const PLATFORM_LABEL = {
  android: 'Android',
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
  ios: 'iOS',
  web: 'Archive',
  other: 'Other',
};

const state = {
  settings: {
    siteTitle: 'Shelf',
    siteSubtitle: 'Personal software builds, ready to download.',
    ownerLabel: 'Private archive',
    showDownloads: true,
    showHearts: true,
  },
  apps: [],
  query: '',
  platform: 'all',
  sort: 'updated',
  view: localStorage.getItem('shelf:view') === 'list' ? 'list' : 'grid',
  likedIds: new Set(JSON.parse(localStorage.getItem('shelf:liked') || '[]')),
  activeAppId: null,
  menuAppId: null,
  hasLoadedOnce: false,
};

const el = {
  navBrandTitle: document.getElementById('navBrandTitle'),
  siteTitle: document.getElementById('siteTitle'),
  siteSubtitle: document.getElementById('siteSubtitle'),
  ownerLabel: document.getElementById('ownerLabel'),
  footerLabel: document.getElementById('footerLabel'),
  statApps: document.getElementById('statApps'),
  statDownloads: document.getElementById('statDownloads'),
  statDownloadsWrap: document.getElementById('statDownloadsWrap'),
  searchExpand: document.getElementById('searchExpand'),
  searchInput: document.getElementById('searchInput'),
  searchClearBtn: document.getElementById('searchClearBtn'),
  themeToggle: document.getElementById('themeToggle'),
  platformTrack: document.getElementById('platformTrack'),
  sortMenuBtn: document.getElementById('sortMenuBtn'),
  sortMenu: document.getElementById('sortMenu'),
  sortLabel: document.getElementById('sortLabel'),
  viewSwitchBtn: document.getElementById('viewSwitchBtn'),
  viewIconGrid: document.getElementById('viewIconGrid'),
  viewIconList: document.getElementById('viewIconList'),
  appsContainer: document.getElementById('appsContainer'),
  emptyState: document.getElementById('emptyState'),
  emptyTitle: document.getElementById('emptyTitle'),
  emptyDesc: document.getElementById('emptyDesc'),
  emptyClearBtn: document.getElementById('emptyClearBtn'),
  cardMenu: document.getElementById('cardMenu'),
  cardMenuHeartLabel: document.getElementById('cardMenuHeartLabel'),

  detailModal: document.getElementById('detailModal'),
  detailIcon: document.getElementById('detailIcon'),
  detailName: document.getElementById('detailName'),
  detailDesc: document.getElementById('detailDesc'),
  detailTags: document.getElementById('detailTags'),
  detailDownloadBtn: document.getElementById('detailDownloadBtn'),
  detailDownloadLabel: document.getElementById('detailDownloadLabel'),
  detailHeartBtn: document.getElementById('detailHeartBtn'),
  detailCopyLinkBtn: document.getElementById('detailCopyLinkBtn'),
  detailReleaseSummary: document.getElementById('detailReleaseSummary'),
  versionList: document.getElementById('versionList'),
  toastStack: document.getElementById('toastStack'),
};

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function monogram(name) {
  const parts = String(name || 'A').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(parts[0] || 'A').slice(0, 2).toUpperCase();
}

function iconMarkup(app, sizeClass = '') {
  const cls = `app-icon ${sizeClass}`.trim();
  if (app.iconUrl) {
    return `<div class="${cls}"><img src="${esc(app.iconUrl)}" alt="${esc(app.name)}" loading="lazy"></div>`;
  }
  return `<div class="${cls}" aria-hidden="true">${esc(monogram(app.name))}</div>`;
}

function relDate(iso) {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function toast(msg, type = 'info') {
  const node = document.createElement('div');
  node.className = `toast ${type}`;
  node.textContent = msg;
  el.toastStack.appendChild(node);
  setTimeout(() => {
    node.style.opacity = '0';
    node.style.transition = 'opacity 0.2s ease';
    setTimeout(() => node.remove(), 220);
  }, 3000);
}

async function copyText(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.appendChild(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  toast(msg, 'ok');
}

function saveLiked() {
  localStorage.setItem('shelf:liked', JSON.stringify([...state.likedIds]));
}

// ---------------------------------------------------------------------------
// 1) Theme Toggle Squash
// ---------------------------------------------------------------------------
const savedTheme = localStorage.getItem('shelf:theme') === 'dark' ? 'dark' : 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
el.themeToggle.classList.toggle('is-on', savedTheme === 'dark');
el.themeToggle.setAttribute('aria-pressed', String(savedTheme === 'dark'));
M.bindSquashPress(document);

el.themeToggle.addEventListener('click', () => {
  const nextDark = document.documentElement.getAttribute('data-theme') !== 'dark';
  document.documentElement.setAttribute('data-theme', nextDark ? 'dark' : 'light');
  localStorage.setItem('shelf:theme', nextDark ? 'dark' : 'light');
  M.animateSquashToggle(el.themeToggle, nextDark);
});

// ---------------------------------------------------------------------------
// 4) Tap Pill Glide (Platform Filter)
// ---------------------------------------------------------------------------
const platformGlider = M.createPillGlider(el.platformTrack);

el.platformTrack.addEventListener('click', (e) => {
  const pill = e.target.closest('.glide-pill');
  if (!pill) return;
  const next = pill.dataset.platform;
  if (next === state.platform) return;
  state.platform = next;
  el.platformTrack.querySelectorAll('.glide-pill').forEach((p) => p.classList.toggle('active', p === pill));
  platformGlider.update(false);
  loadApps({ showSkeleton: true });
});

// ---------------------------------------------------------------------------
// 7) Origin Aware Menus (Sort + Card Menu)
// ---------------------------------------------------------------------------
const SORT_LABELS = {
  updated: 'Recent',
  name: 'Name',
  downloads: 'Downloads',
  likes: 'Liked',
  size: 'Size',
};

el.sortMenuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  M.toggleOriginMenu(el.sortMenuBtn, el.sortMenu, 'end');
});

el.sortMenu.addEventListener('click', (e) => {
  const item = e.target.closest('[data-sort]');
  if (!item) return;
  state.sort = item.dataset.sort;
  el.sortLabel.textContent = SORT_LABELS[state.sort] || 'Recent';
  el.sortMenu.querySelectorAll('.menu-item').forEach((m) => m.classList.toggle('is-active', m === item));
  M.closeOriginMenu();
  loadApps({ showSkeleton: true });
});

el.cardMenu.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-card-action]');
  if (!btn || !state.menuAppId) return;
  const app = state.apps.find((a) => a.id === state.menuAppId);
  M.closeOriginMenu();
  if (!app) return;
  const action = btn.dataset.cardAction;
  if (action === 'details') {
    openDetail(app.id);
  } else if (action === 'copy' && app.latestDownloadUrl) {
    copyText(`${location.origin}${app.latestDownloadUrl}`, 'Download link copied');
  } else if (action === 'heart') {
    toggleHeart(app.id);
  }
});

// ---------------------------------------------------------------------------
// 8) Search Expand
// ---------------------------------------------------------------------------
let searchTimer = null;
M.bindExpandableSearch(el.searchExpand, el.searchInput, el.searchClearBtn, (val) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = val;
    loadApps({ showSkeleton: false });
  }, 150);
});

// ---------------------------------------------------------------------------
// View Toggle
// ---------------------------------------------------------------------------
function syncViewIcons() {
  const isList = state.view === 'list';
  el.appsContainer.className = isList ? 'apps-list' : 'apps-grid';
  el.viewIconGrid.classList.toggle('hidden', isList);
  el.viewIconList.classList.toggle('hidden', !isList);
}
syncViewIcons();

el.viewSwitchBtn.addEventListener('click', () => {
  state.view = state.view === 'grid' ? 'list' : 'grid';
  localStorage.setItem('shelf:view', state.view);
  renderApps(true);
});

el.emptyClearBtn.addEventListener('click', () => {
  state.query = '';
  state.platform = 'all';
  el.searchInput.value = '';
  el.searchExpand.classList.remove('has-value', 'is-expanded');
  el.platformTrack.querySelectorAll('.glide-pill').forEach((p) => p.classList.toggle('active', p.dataset.platform === 'all'));
  platformGlider.update(false);
  loadApps({ showSkeleton: true });
});

// ---------------------------------------------------------------------------
// Data Loading & 5) Skeleton Handoff
// ---------------------------------------------------------------------------
async function loadInfo() {
  const res = await fetch('/api/public/info');
  if (!res.ok) return;
  const data = await res.json();
  state.settings = { ...state.settings, ...(data.settings || {}) };
  document.title = `${state.settings.siteTitle} — Application Archive`;
  el.navBrandTitle.textContent = state.settings.siteTitle;
  el.siteTitle.textContent = state.settings.siteTitle;
  el.siteSubtitle.textContent = state.settings.siteSubtitle;
  el.ownerLabel.textContent = state.settings.ownerLabel;
  el.footerLabel.textContent = `${state.settings.siteTitle} — Direct downloads with SHA-256 verification`;
  el.statApps.textContent = String(data.stats?.totalApps ?? 0);
  el.statDownloads.textContent = String(data.stats?.totalDownloads ?? 0);
  el.statDownloadsWrap.classList.toggle('hidden', state.settings.showDownloads === false);
}

async function loadApps({ showSkeleton = false } = {}) {
  if (showSkeleton || !state.hasLoadedOnce) {
    M.renderSkeletonGrid(el.appsContainer, state.view === 'list' ? 4 : 6);
    el.emptyState.classList.add('hidden');
  }
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.platform !== 'all') params.set('platform', state.platform);
  params.set('sort', state.sort);

  const startedAt = performance.now();
  const res = await fetch(`/api/public/apps?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to load applications');
  const data = await res.json();

  const wait = showSkeleton || !state.hasLoadedOnce ? Math.max(0, 260 - (performance.now() - startedAt)) : 0;
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));

  state.apps = data.apps || [];
  state.hasLoadedOnce = true;
  renderApps(true);
}

function renderApps(animateIn = false) {
  syncViewIcons();

  if (state.apps.length === 0) {
    el.appsContainer.innerHTML = '';
    el.emptyState.classList.remove('hidden');
    const filtering = Boolean(state.query || state.platform !== 'all');
    el.emptyTitle.textContent = filtering ? 'No matching builds' : 'Nothing published yet';
    el.emptyDesc.textContent = filtering
      ? 'Try clearing your search or choosing another platform.'
      : 'Check back soon once the first build is uploaded.';
    el.emptyClearBtn.classList.toggle('hidden', !filtering);
    return;
  }

  el.emptyState.classList.add('hidden');
  el.appsContainer.innerHTML = state.apps
    .map((app, i) => {
      const idx = String(i + 1).padStart(2, '0');
      const latest = app.latestVersion;
      const pLabel = PLATFORM_LABEL[app.platform] || 'Other';
      const liked = state.likedIds.has(app.id);
      const heartHtml = state.settings.showHearts
        ? `<button type="button" class="heart-btn ${liked ? 'is-liked' : ''}" data-heart-id="${esc(app.id)}" aria-label="${liked ? 'Unlike' : 'Like'} ${esc(app.name)}">${M.createHeartMarkup(liked, app.likes || 0, true)}</button>`
        : '';

      const dlBtn = latest
        ? `<button type="button" class="btn btn-sm btn-progress" data-magnetic data-download-url="${esc(app.latestDownloadUrl)}" data-download-name="${esc(latest.originalName)}"><span class="btn-fill"></span><span class="btn-label">Download</span></button>`
        : `<button type="button" class="btn btn-sm btn-secondary" disabled>Unavailable</button>`;

      const metaItems = [
        latest ? M.formatBytes(latest.size) : 'no file',
        state.settings.showDownloads ? `${app.totalDownloads} dl` : null,
        relDate(app.updatedAt),
      ].filter(Boolean);

      return `
        <article class="app-card ${animateIn ? 'is-entering' : ''}" style="${animateIn ? `animation-delay:${Math.min(i * 42, 280)}ms` : ''}" data-app-id="${esc(app.id)}" tabindex="0" role="button">
          <div class="card-index">
            <span>#${idx}</span>
            <span>${esc(pLabel)}</span>
          </div>
          <div class="card-head">
            ${iconMarkup(app)}
            <div class="card-title-group">
              <h3 class="card-title" title="${esc(app.name)}">${esc(app.name)}</h3>
              <div class="card-badges">
                ${latest ? `<span class="chip">v${esc(latest.version.replace(/^v/i, ''))}</span>` : `<span class="chip">Pending</span>`}
                ${app.versionCount > 1 ? `<span class="chip">${app.versionCount} builds</span>` : ''}
              </div>
            </div>
          </div>
          <p class="card-desc">${esc(app.description || (latest ? latest.originalName : ''))}</p>
          <div class="card-meta">${metaItems.map((m) => `<span>${esc(m)}</span>`).join('<span>·</span>')}</div>
          <div class="card-actions">
            <div class="card-actions-left">
              ${dlBtn}
              ${heartHtml}
            </div>
            <button type="button" class="btn btn-ghost btn-icon" data-card-menu="${esc(app.id)}" aria-label="More options for ${esc(app.name)}" aria-haspopup="menu" aria-expanded="false">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>
              </svg>
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  M.bindMagneticButtons(el.appsContainer);
  M.bindVelocityTilt(el.appsContainer, '.app-card');
}

// ---------------------------------------------------------------------------
// 10) Liquid Heart
// ---------------------------------------------------------------------------
async function toggleHeart(appId) {
  const app = state.apps.find((a) => a.id === appId);
  if (!app) return;
  const nextLiked = !state.likedIds.has(appId);
  if (nextLiked) state.likedIds.add(appId);
  else state.likedIds.delete(appId);
  saveLiked();

  app.likes = Math.max(0, (app.likes || 0) + (nextLiked ? 1 : -1));
  syncHeartButtons(appId, nextLiked, app.likes, nextLiked);

  try {
    const res = await fetch(`/api/public/apps/${encodeURIComponent(appId)}/heart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ liked: nextLiked }),
    });
    if (res.ok) {
      const data = await res.json();
      app.likes = data.likes;
      syncHeartButtons(appId, nextLiked, app.likes, false);
    }
  } catch {
    // ignore transient error
  }
}

function syncHeartButtons(appId, liked, count, burst) {
  document.querySelectorAll(`[data-heart-id="${CSS.escape(appId)}"]`).forEach((btn) => {
    btn.classList.toggle('is-liked', liked);
    const countEl = btn.querySelector('.heart-count');
    if (countEl) countEl.textContent = String(count);
    if (burst) M.triggerHeartBurst(btn);
  });
  if (state.activeAppId === appId && !el.detailModal.classList.contains('hidden')) {
    el.detailHeartBtn.classList.toggle('is-liked', liked);
    const c = el.detailHeartBtn.querySelector('.heart-count');
    if (c) c.textContent = String(count);
    if (burst) M.triggerHeartBurst(el.detailHeartBtn);
  }
}

// ---------------------------------------------------------------------------
// Detail Modal
// ---------------------------------------------------------------------------
function openDetail(appId) {
  const app = state.apps.find((a) => a.id === appId);
  if (!app) return;
  state.activeAppId = appId;
  renderDetail(app);
  el.detailModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  M.bindMagneticButtons(el.detailModal);
}

function closeDetail() {
  el.detailModal.classList.add('hidden');
  document.body.style.overflow = '';
  state.activeAppId = null;
}

function renderDetail(app) {
  el.detailIcon.outerHTML = iconMarkup(app, 'app-icon-lg').replace('<div ', '<div id="detailIcon" ');
  el.detailIcon = document.getElementById('detailIcon');
  el.detailName.textContent = app.name;
  el.detailDesc.textContent = app.description || 'No description provided.';
  el.detailTags.innerHTML = [
    `<span class="chip">${esc(PLATFORM_LABEL[app.platform] || 'Other')}</span>`,
    ...(app.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`),
  ].join('');

  const latest = app.latestVersion;
  if (latest) {
    el.detailDownloadBtn.classList.remove('hidden');
    el.detailCopyLinkBtn.classList.remove('hidden');
    el.detailDownloadLabel.textContent = `Download v${latest.version.replace(/^v/i, '')} (${M.formatBytes(latest.size)})`;
    el.detailDownloadBtn.dataset.downloadUrl = app.latestDownloadUrl;
    el.detailDownloadBtn.dataset.downloadName = latest.originalName;
  } else {
    el.detailDownloadBtn.classList.add('hidden');
    el.detailCopyLinkBtn.classList.add('hidden');
  }

  const liked = state.likedIds.has(app.id);
  el.detailHeartBtn.classList.toggle('hidden', !state.settings.showHearts);
  el.detailHeartBtn.classList.toggle('is-liked', liked);
  el.detailHeartBtn.innerHTML = M.createHeartMarkup(liked, app.likes || 0, true);

  el.detailReleaseSummary.textContent = `${app.versionCount} build${app.versionCount === 1 ? '' : 's'}`;
  el.versionList.innerHTML = app.versions
    .map((v) => {
      const isLatest = v.id === app.latestVersionId;
      return `
        <div class="version-row ${isLatest ? 'is-latest' : ''}">
          <div class="version-top">
            <div class="version-left">
              <span class="version-tag">v${esc(v.version.replace(/^v/i, ''))}</span>
              ${isLatest ? '<span class="chip chip-published">Latest</span>' : ''}
              <span class="version-file">${esc(v.originalName)}</span>
            </div>
            <button type="button" class="btn btn-sm btn-progress" data-magnetic data-download-url="${esc(v.downloadUrl)}" data-download-name="${esc(v.originalName)}">
              <span class="btn-fill"></span>
              <span class="btn-label">Download</span>
            </button>
          </div>
          <div class="version-meta">
            <span>${M.formatBytes(v.size)}</span>
            ${state.settings.showDownloads ? `<span>${v.downloadCount} downloads</span>` : ''}
            <span>${relDate(v.uploadedAt)}</span>
          </div>
          ${v.changelog ? `<p class="version-notes">${esc(v.changelog)}</p>` : ''}
          ${
            v.sha256
              ? `<div class="checksum-row">
                   <span>SHA-256</span>
                   <code title="${esc(v.sha256)}">${esc(v.sha256)}</code>
                   <button type="button" class="btn btn-ghost btn-sm" data-copy-hash="${esc(v.sha256)}">Copy</button>
                 </div>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  M.bindMagneticButtons(el.versionList);
}

el.detailModal.addEventListener('click', (e) => {
  if (e.target === el.detailModal || e.target.closest('[data-close="detailModal"]')) {
    closeDetail();
    return;
  }
  const copyHash = e.target.closest('[data-copy-hash]');
  if (copyHash) {
    copyText(copyHash.dataset.copyHash, 'SHA-256 copied');
    return;
  }
  const dlBtn = e.target.closest('[data-download-url]');
  if (dlBtn) {
    handleDownloadClick(dlBtn);
  }
});

el.detailHeartBtn.addEventListener('click', () => {
  if (state.activeAppId) toggleHeart(state.activeAppId);
});

el.detailCopyLinkBtn.addEventListener('click', () => {
  const app = state.apps.find((a) => a.id === state.activeAppId);
  if (app && app.latestDownloadUrl) {
    copyText(`${location.origin}${app.latestDownloadUrl}`, 'Download link copied');
  }
});

// ---------------------------------------------------------------------------
// Delegated Card Clicks & Downloads (6) Button to Progress)
// ---------------------------------------------------------------------------
async function handleDownloadClick(btn) {
  try {
    await M.runDownloadWithButtonProgress(
      btn,
      btn.dataset.downloadUrl,
      btn.dataset.downloadName,
      () => {
        toast(`Saved ${btn.dataset.downloadName}`, 'ok');
        loadInfo();
        loadApps({ showSkeleton: false }).catch(() => {});
      }
    );
  } catch (err) {
    toast(err.message || 'Download failed', 'error');
  }
}

el.appsContainer.addEventListener('click', (e) => {
  const heartBtn = e.target.closest('[data-heart-id]');
  if (heartBtn) {
    e.stopPropagation();
    toggleHeart(heartBtn.dataset.heartId);
    return;
  }
  const dlBtn = e.target.closest('[data-download-url]');
  if (dlBtn) {
    e.stopPropagation();
    handleDownloadClick(dlBtn);
    return;
  }
  const menuBtn = e.target.closest('[data-card-menu]');
  if (menuBtn) {
    e.stopPropagation();
    state.menuAppId = menuBtn.dataset.cardMenu;
    const liked = state.likedIds.has(state.menuAppId);
    el.cardMenuHeartLabel.textContent = liked ? 'Remove favorite' : 'Favorite';
    M.toggleOriginMenu(menuBtn, el.cardMenu, 'end');
    return;
  }
  const card = e.target.closest('.app-card');
  if (card) openDetail(card.dataset.appId);
});

el.appsContainer.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('app-card')) {
    e.preventDefault();
    openDetail(e.target.dataset.appId);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !el.detailModal.classList.contains('hidden')) closeDetail();
});

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
M.bindMagneticButtons(document);
loadInfo()
  .then(() => loadApps({ showSkeleton: true }))
  .catch((err) => toast(err.message || 'Could not load shelf', 'error'));
