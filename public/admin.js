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
  mode: 'login', // login | setup
  apps: [],
  overview: null,
  activeAppId: null,
  uploadMode: 'new',
  selectedFile: null,
  uploadPublished: true,
  showDownloads: true,
  showHearts: true,
};

const el = {
  dropOverlay: document.getElementById('dropOverlay'),
  authView: document.getElementById('authView'),
  authForm: document.getElementById('authForm'),
  authHeading: document.getElementById('authHeading'),
  authDesc: document.getElementById('authDesc'),
  authNotice: document.getElementById('authNotice'),
  passwordFieldGroup: document.getElementById('passwordFieldGroup'),
  authPassword: document.getElementById('authPassword'),
  confirmPasswordGroup: document.getElementById('confirmPasswordGroup'),
  authPasswordConfirm: document.getElementById('authPasswordConfirm'),
  authSubmitBtn: document.getElementById('authSubmitBtn'),

  consoleView: document.getElementById('consoleView'),
  themeToggle: document.getElementById('themeToggle'),
  openUploadBtn: document.getElementById('openUploadBtn'),
  emptyUploadBtn: document.getElementById('emptyUploadBtn'),
  logoutBtn: document.getElementById('logoutBtn'),
  adminTabs: document.getElementById('adminTabs'),

  stApps: document.getElementById('stApps'),
  stPublished: document.getElementById('stPublished'),
  stStorage: document.getElementById('stStorage'),
  stEngagement: document.getElementById('stEngagement'),
  adminAppsBody: document.getElementById('adminAppsBody'),
  adminAppsEmpty: document.getElementById('adminAppsEmpty'),

  serverKvList: document.getElementById('serverKvList'),
  activityList: document.getElementById('activityList'),
  copyShareUrlBtn: document.getElementById('copyShareUrlBtn'),

  settingsForm: document.getElementById('settingsForm'),
  setSiteTitle: document.getElementById('setSiteTitle'),
  setSiteSubtitle: document.getElementById('setSiteSubtitle'),
  setOwnerLabel: document.getElementById('setOwnerLabel'),
  toggleShowDownloads: document.getElementById('toggleShowDownloads'),
  toggleShowHearts: document.getElementById('toggleShowHearts'),

  passwordForm: document.getElementById('passwordForm'),
  curPwInput: document.getElementById('curPwInput'),
  newPwInput: document.getElementById('newPwInput'),
  pwError: document.getElementById('pwError'),
  sessionsList: document.getElementById('sessionsList'),
  revokeSessionsBtn: document.getElementById('revokeSessionsBtn'),

  uploadModal: document.getElementById('uploadModal'),
  uploadForm: document.getElementById('uploadForm'),
  uploadModeTrack: document.getElementById('uploadModeTrack'),
  fileDropzone: document.getElementById('fileDropzone'),
  appFileInput: document.getElementById('appFileInput'),
  dzEmpty: document.getElementById('dzEmpty'),
  dzSelected: document.getElementById('dzSelected'),
  dzFileName: document.getElementById('dzFileName'),
  dzFileSize: document.getElementById('dzFileSize'),
  dzChangeBtn: document.getElementById('dzChangeBtn'),
  existingAppGroup: document.getElementById('existingAppGroup'),
  existingAppSelect: document.getElementById('existingAppSelect'),
  newAppFields: document.getElementById('newAppFields'),
  upName: document.getElementById('upName'),
  upPlatform: document.getElementById('upPlatform'),
  upDesc: document.getElementById('upDesc'),
  upTags: document.getElementById('upTags'),
  upIcon: document.getElementById('upIcon'),
  upPublishedToggle: document.getElementById('upPublishedToggle'),
  upVersion: document.getElementById('upVersion'),
  upChangelog: document.getElementById('upChangelog'),
  upError: document.getElementById('upError'),
  upSubmitBtn: document.getElementById('upSubmitBtn'),

  detailModal: document.getElementById('detailModal'),
  manageIcon: document.getElementById('manageIcon'),
  manageTitle: document.getElementById('manageTitle'),
  manageDesc: document.getElementById('manageDesc'),
  manageBadges: document.getElementById('manageBadges'),
  manageNewVerBtn: document.getElementById('manageNewVerBtn'),
  manageEditBtn: document.getElementById('manageEditBtn'),
  manageCopyBtn: document.getElementById('manageCopyBtn'),
  manageDeleteAppBtn: document.getElementById('manageDeleteAppBtn'),
  manageSummary: document.getElementById('manageSummary'),
  manageVersionList: document.getElementById('manageVersionList'),

  editModal: document.getElementById('editModal'),
  editForm: document.getElementById('editForm'),
  edName: document.getElementById('edName'),
  edPlatform: document.getElementById('edPlatform'),
  edDesc: document.getElementById('edDesc'),
  edTags: document.getElementById('edTags'),
  edIconPreview: document.getElementById('edIconPreview'),
  edIconInput: document.getElementById('edIconInput'),
  edRemoveIconBtn: document.getElementById('edRemoveIconBtn'),
  edError: document.getElementById('edError'),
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
    return `<div class="${cls}"><img src="${esc(app.iconUrl)}" alt="${esc(app.name)}"></div>`;
  }
  return `<div class="${cls}" aria-hidden="true">${esc(monogram(app.name))}</div>`;
}

function formatUptime(sec) {
  const s = Number(sec) || 0;
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

function relDate(iso) {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function detectPlatform(filename) {
  const l = String(filename || '').toLowerCase();
  if (l.endsWith('.apk') || l.endsWith('.aab')) return 'android';
  if (l.endsWith('.exe') || l.endsWith('.msi') || l.endsWith('.msix')) return 'windows';
  if (l.endsWith('.dmg') || l.endsWith('.pkg')) return 'macos';
  if (l.endsWith('.appimage') || l.endsWith('.deb') || l.endsWith('.rpm')) return 'linux';
  if (l.endsWith('.ipa')) return 'ios';
  if (l.endsWith('.zip') || l.endsWith('.tar.gz') || l.endsWith('.tgz') || l.endsWith('.7z')) return 'web';
  return 'other';
}

function guessFromFilename(filename) {
  let stem = String(filename || '');
  const dot = stem.lastIndexOf('.');
  if (dot > 0) stem = stem.slice(0, dot);
  let version = '1.0.0';
  const m = /(?:^|[-_\s.])v?(\d+\.\d+(?:\.\d+)?(?:[-+][0-9A-Za-z.]+)?)$/i.exec(stem);
  if (m) {
    version = m[1];
    stem = stem.slice(0, m.index).trim();
  }
  const cleanName = stem.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return {
    name: cleanName ? cleanName.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : 'My App',
    version,
    platform: detectPlatform(filename),
  };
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
  }, 3200);
}

async function api(url, opts = {}) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url !== '/api/admin/login') {
    showAuthView({ authenticated: false, setupRequired: false, setupAllowed: false });
    throw new Error('Session expired — sign in again');
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// ---------------------------------------------------------------------------
// Theme Switch (Toggle Squash)
// ---------------------------------------------------------------------------
const savedTheme = localStorage.getItem('shelf:theme') === 'dark' ? 'dark' : 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
el.themeToggle.classList.toggle('is-on', savedTheme === 'dark');
M.bindSquashPress(document);

el.themeToggle.addEventListener('click', () => {
  const nextDark = document.documentElement.getAttribute('data-theme') !== 'dark';
  document.documentElement.setAttribute('data-theme', nextDark ? 'dark' : 'light');
  localStorage.setItem('shelf:theme', nextDark ? 'dark' : 'light');
  M.animateSquashToggle(el.themeToggle, nextDark);
});

// ---------------------------------------------------------------------------
// Auth Gate
// ---------------------------------------------------------------------------
function showAuthView(status) {
  el.consoleView.classList.add('hidden');
  el.authView.classList.remove('hidden');
  el.authNotice.classList.add('hidden');

  if (status.setupRequired && status.setupAllowed) {
    state.mode = 'setup';
    el.authHeading.textContent = 'Create admin password';
    el.authDesc.textContent = 'First-time local setup. Only you can manage uploads, drafts, and server settings.';
    el.confirmPasswordGroup.classList.remove('hidden');
    el.authSubmitBtn.textContent = 'Set password & unlock';
    el.passwordFieldGroup.classList.remove('hidden');
    el.authSubmitBtn.disabled = false;
  } else if (status.setupRequired && !status.setupAllowed) {
    state.mode = 'blocked';
    el.authHeading.textContent = 'Password not configured';
    el.authDesc.textContent = 'Set the ADMIN_PASSWORD environment variable on your hosting provider and redeploy.';
    el.passwordFieldGroup.classList.add('hidden');
    el.confirmPasswordGroup.classList.add('hidden');
    el.authSubmitBtn.disabled = true;
  } else {
    state.mode = 'login';
    el.authHeading.textContent = 'Sign in';
    el.authDesc.textContent = 'Private server interface. Only you can upload, publish, or remove builds.';
    el.passwordFieldGroup.classList.remove('hidden');
    el.confirmPasswordGroup.classList.add('hidden');
    el.authSubmitBtn.textContent = 'Unlock console';
    el.authSubmitBtn.disabled = false;
  }
}

el.authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.authNotice.classList.add('hidden');
  if (state.mode === 'blocked') return;

  const pw = el.authPassword.value;
  if (state.mode === 'setup') {
    if (pw.length < 8) {
      el.authNotice.textContent = 'Use at least 8 characters.';
      el.authNotice.classList.remove('hidden');
      return;
    }
    if (pw !== el.authPasswordConfirm.value) {
      el.authNotice.textContent = 'Passwords do not match.';
      el.authNotice.classList.remove('hidden');
      return;
    }
  }

  el.authSubmitBtn.disabled = true;
  try {
    await api(state.mode === 'setup' ? '/api/admin/setup' : '/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw }),
    });
    el.authPassword.value = '';
    el.authPasswordConfirm.value = '';
    enterConsole();
  } catch (err) {
    el.authNotice.textContent = err.message;
    el.authNotice.classList.remove('hidden');
  } finally {
    el.authSubmitBtn.disabled = false;
  }
});

el.logoutBtn.addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' });
  showAuthView({ authenticated: false, setupRequired: false, setupAllowed: false });
});

// ---------------------------------------------------------------------------
// Console Tabs (Tap Pill Glide)
// ---------------------------------------------------------------------------
const tabGlider = M.createPillGlider(el.adminTabs);
const uploadModeGlider = M.createPillGlider(el.uploadModeTrack);

el.adminTabs.addEventListener('click', (e) => {
  const pill = e.target.closest('.glide-pill');
  if (!pill) return;
  const target = pill.dataset.tab;
  el.adminTabs.querySelectorAll('.glide-pill').forEach((p) => p.classList.toggle('active', p === pill));
  tabGlider.update(false);
  ['apps', 'server', 'settings', 'security'].forEach((t) => {
    document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== target);
  });
});

// ---------------------------------------------------------------------------
// Load & Render Console Data
// ---------------------------------------------------------------------------
async function enterConsole() {
  el.authView.classList.add('hidden');
  el.consoleView.classList.remove('hidden');
  requestAnimationFrame(() => tabGlider.update(true));
  M.bindMagneticButtons(el.consoleView);
  await refreshAll();
}

async function refreshAll(refreshDetail = false) {
  const [ov, appsRes] = await Promise.all([api('/api/admin/overview'), api('/api/admin/apps')]);
  state.overview = ov;
  state.apps = appsRes.apps || [];
  renderOverview(ov);
  renderAppsTable();
  if (refreshDetail && state.activeAppId && !el.detailModal.classList.contains('hidden')) {
    const found = state.apps.find((a) => a.id === state.activeAppId);
    if (found) renderDetail(found);
    else closeModal('detailModal');
  }
}

function renderOverview(ov) {
  const s = ov.stats;
  el.stApps.textContent = String(s.totalApps);
  el.stPublished.textContent = `${s.publishedApps} / ${s.totalApps}`;
  el.stStorage.textContent = M.formatBytes(s.totalSize);
  el.stEngagement.textContent = `${s.totalDownloads} / ${s.totalLikes}`;

  const sv = ov.server;
  const kvs = [
    ['Storage backend', sv.storageType === 's3' ? `S3/R2 · ${sv.storageTarget}` : 'Local disk'],
    ['Path / target', sv.storageTarget],
    ['Uptime', formatUptime(sv.uptimeSec)],
    ['Memory (RSS)', M.formatBytes(sv.rssBytes)],
    ['Node runtime', sv.nodeVersion],
    ['Max upload size', M.formatBytes(sv.maxFileBytes)],
  ];
  el.serverKvList.innerHTML = kvs
    .map(([k, v]) => `<div class="kv-item"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`)
    .join('');

  el.activityList.innerHTML = (ov.activity || []).length
    ? ov.activity
        .map(
          (item) => `<div class="activity-item"><span>${esc(item.message)}</span><span class="activity-time">${esc(relDate(item.at))}</span></div>`
        )
        .join('')
    : `<p class="muted" style="margin:8px 0">No activity recorded yet.</p>`;

  // Settings
  const st = ov.settings || {};
  el.setSiteTitle.value = st.siteTitle || 'Shelf';
  el.setSiteSubtitle.value = st.siteSubtitle || '';
  el.setOwnerLabel.value = st.ownerLabel || '';
  state.showDownloads = st.showDownloads !== false;
  state.showHearts = st.showHearts !== false;
  el.toggleShowDownloads.classList.toggle('is-on', state.showDownloads);
  el.toggleShowHearts.classList.toggle('is-on', state.showHearts);

  // Sessions
  el.sessionsList.innerHTML = (ov.sessions || [])
    .map(
      (sess) => `
      <div class="activity-item">
        <div>
          <div style="font-weight:${sess.current ? '600' : '400'}">${sess.current ? 'This device' : 'Signed-in session'} <span class="mono muted" style="font-size:11px">(${esc(sess.ip)})</span></div>
          <div class="muted" style="font-size:11.5px;max-width:300px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(sess.userAgent || 'Browser')}</div>
        </div>
        <span class="activity-time">${esc(relDate(sess.lastSeenAt))}</span>
      </div>`
    )
    .join('');
}

function renderAppsTable() {
  if (state.apps.length === 0) {
    el.adminAppsBody.innerHTML = '';
    el.adminAppsEmpty.classList.remove('hidden');
    return;
  }
  el.adminAppsEmpty.classList.add('hidden');
  el.adminAppsBody.innerHTML = state.apps
    .map((app) => {
      const latest = app.latestVersion;
      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:12px">
              ${iconMarkup(app, 'app-icon-sm')}
              <div>
                <div style="font-weight:600">${esc(app.name)}</div>
                <div class="mono muted" style="font-size:11px">${esc(PLATFORM_LABEL[app.platform] || 'Other')} · ${app.versionCount} build${app.versionCount === 1 ? '' : 's'}</div>
              </div>
            </div>
          </td>
          <td class="mono">${latest ? `v${esc(latest.version.replace(/^v/i, ''))}` : '—'}</td>
          <td class="mono">${latest ? M.formatBytes(latest.size) : '—'}</td>
          <td class="mono muted" style="font-size:12px">${app.totalDownloads} dl · ${app.likes || 0} ♥</td>
          <td>
            <button type="button" class="squash-toggle ${app.published ? 'is-on' : ''}" data-toggle-pub="${esc(app.id)}" role="switch" aria-pressed="${app.published}" title="${app.published ? 'Published — click to hide' : 'Hidden draft — click to publish'}">
              <span class="squash-thumb"></span>
            </button>
          </td>
          <td style="text-align:right">
            <button type="button" class="btn btn-secondary btn-sm" data-manage-app="${esc(app.id)}">Manage</button>
          </td>
        </tr>
      `;
    })
    .join('');
  M.bindSquashPress(el.adminAppsBody);
}

el.adminAppsBody.addEventListener('click', async (e) => {
  const toggleBtn = e.target.closest('[data-toggle-pub]');
  if (toggleBtn) {
    const id = toggleBtn.dataset.togglePub;
    const app = state.apps.find((a) => a.id === id);
    if (!app) return;
    const next = !app.published;
    app.published = next;
    M.animateSquashToggle(toggleBtn, next);
    try {
      await api(`/api/admin/apps/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: next }),
      });
      toast(next ? `${app.name} is now public` : `${app.name} hidden from shelf`, 'ok');
      refreshAll(false);
    } catch (err) {
      app.published = !next;
      M.animateSquashToggle(toggleBtn, !next);
      toast(err.message, 'error');
    }
    return;
  }
  const manageBtn = e.target.closest('[data-manage-app]');
  if (manageBtn) openDetail(manageBtn.dataset.manageApp);
});

// ---------------------------------------------------------------------------
// Settings & Security Handlers
// ---------------------------------------------------------------------------
el.toggleShowDownloads.addEventListener('click', () => {
  state.showDownloads = !state.showDownloads;
  M.animateSquashToggle(el.toggleShowDownloads, state.showDownloads);
});
el.toggleShowHearts.addEventListener('click', () => {
  state.showHearts = !state.showHearts;
  M.animateSquashToggle(el.toggleShowHearts, state.showHearts);
});

el.settingsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        siteTitle: el.setSiteTitle.value.trim(),
        siteSubtitle: el.setSiteSubtitle.value.trim(),
        ownerLabel: el.setOwnerLabel.value.trim(),
        showDownloads: state.showDownloads,
        showHearts: state.showHearts,
      }),
    });
    toast('Site settings saved', 'ok');
    refreshAll(false);
  } catch (err) {
    toast(err.message, 'error');
  }
});

el.passwordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.pwError.classList.add('hidden');
  try {
    await api('/api/admin/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: el.curPwInput.value,
        newPassword: el.newPwInput.value,
      }),
    });
    el.passwordForm.reset();
    toast('Password updated & other sessions signed out', 'ok');
    refreshAll(false);
  } catch (err) {
    el.pwError.textContent = err.message;
    el.pwError.classList.remove('hidden');
  }
});

// 2) Hold to confirm: Revoke other sessions
M.attachHoldConfirm(el.revokeSessionsBtn, {
  label: 'Hold to sign out others',
  holdingLabel: 'Signing out…',
  onConfirm: async () => {
    try {
      await api('/api/admin/sessions/revoke', { method: 'POST' });
      toast('Signed out all other devices', 'ok');
      refreshAll(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  },
});

el.copyShareUrlBtn.addEventListener('click', async () => {
  const url = `${location.origin}/`;
  try { await navigator.clipboard.writeText(url); } catch {}
  toast(`Copied ${url}`, 'ok');
});

// ---------------------------------------------------------------------------
// Modals
// ---------------------------------------------------------------------------
function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  M.bindMagneticButtons(document.getElementById(id));
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
  const anyOpen = [...document.querySelectorAll('.modal-backdrop')].some((m) => !m.classList.contains('hidden'));
  if (!anyOpen) document.body.style.overflow = '';
}

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => closeModal(btn.dataset.close));
});
document.querySelectorAll('.modal-backdrop').forEach((bd) => {
  bd.addEventListener('click', (e) => {
    if (e.target === bd) closeModal(bd.id);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const openBackdrops = [...document.querySelectorAll('.modal-backdrop')].filter((m) => !m.classList.contains('hidden'));
  if (openBackdrops.length === 0) return;
  openBackdrops.sort((a, b) => Number(getComputedStyle(b).zIndex || 0) - Number(getComputedStyle(a).zIndex || 0));
  closeModal(openBackdrops[0].id);
});

// ---------------------------------------------------------------------------
// Upload Modal + 6) Button to Progress
// ---------------------------------------------------------------------------
function setUploadMode(mode, preselectId = null) {
  state.uploadMode = mode;
  el.uploadModeTrack.querySelectorAll('.glide-pill').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  uploadModeGlider.update(false);
  const isVer = mode === 'version';
  el.existingAppGroup.classList.toggle('hidden', !isVer);
  el.newAppFields.classList.toggle('hidden', isVer);
  if (isVer) {
    el.existingAppSelect.innerHTML = state.apps.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('');
    if (preselectId) el.existingAppSelect.value = preselectId;
  }
}

function setSelectedFile(file) {
  state.selectedFile = file || null;
  if (!file) {
    el.dzEmpty.classList.remove('hidden');
    el.dzSelected.classList.add('hidden');
    el.appFileInput.value = '';
    return;
  }
  el.dzEmpty.classList.add('hidden');
  el.dzSelected.classList.remove('hidden');
  el.dzFileName.textContent = file.name;
  el.dzFileSize.textContent = M.formatBytes(file.size);
  const g = guessFromFilename(file.name);
  if (state.uploadMode === 'new' && !el.upName.value.trim()) el.upName.value = g.name;
  if (state.uploadMode === 'new') el.upPlatform.value = g.platform;
  if (!el.upVersion.value.trim()) el.upVersion.value = g.version;
}

function openUpload({ mode = 'new', appId = null, file = null } = {}) {
  el.uploadForm.reset();
  el.upError.classList.add('hidden');
  setSelectedFile(null);
  state.uploadPublished = true;
  el.upPublishedToggle.classList.add('is-on');
  openModal('uploadModal');
  const effMode = mode === 'version' && state.apps.length > 0 ? 'version' : 'new';
  setUploadMode(effMode, appId);
  el.uploadModeTrack.querySelector('[data-mode="version"]').disabled = state.apps.length === 0;
  requestAnimationFrame(() => uploadModeGlider.update(true));
  if (file) setSelectedFile(file);
}

el.openUploadBtn.addEventListener('click', () => openUpload());
el.emptyUploadBtn.addEventListener('click', () => openUpload());
el.uploadModeTrack.addEventListener('click', (e) => {
  const b = e.target.closest('.glide-pill');
  if (b && !b.disabled) setUploadMode(b.dataset.mode);
});
el.upPublishedToggle.addEventListener('click', () => {
  state.uploadPublished = !state.uploadPublished;
  M.animateSquashToggle(el.upPublishedToggle, state.uploadPublished);
});

el.fileDropzone.addEventListener('click', (e) => {
  if (e.target !== el.dzChangeBtn) el.appFileInput.click();
});
el.dzChangeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setSelectedFile(null);
  el.appFileInput.click();
});
el.appFileInput.addEventListener('change', () => {
  if (el.appFileInput.files?.[0]) setSelectedFile(el.appFileInput.files[0]);
});
['dragenter', 'dragover'].forEach((ev) => {
  el.fileDropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    el.fileDropzone.classList.add('dragover');
  });
});
['dragleave', 'drop'].forEach((ev) => {
  el.fileDropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    el.fileDropzone.classList.remove('dragover');
  });
});
el.fileDropzone.addEventListener('drop', (e) => {
  if (e.dataTransfer?.files?.[0]) setSelectedFile(e.dataTransfer.files[0]);
});

function uploadStream(url, file, headers, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded, e.total);
    });
    xhr.addEventListener('load', () => {
      const data = JSON.parse(xhr.responseText || '{}');
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data.error || `Upload failed (${xhr.status})`));
    });
    xhr.addEventListener('error', () => reject(new Error('Network error')));
    xhr.send(file);
  });
}

el.uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.upError.classList.add('hidden');
  if (!state.selectedFile) {
    el.upError.textContent = 'Select a file to upload.';
    el.upError.classList.remove('hidden');
    return;
  }
  const version = el.upVersion.value.trim();
  if (!version) {
    el.upError.textContent = 'Version is required.';
    el.upError.classList.remove('hidden');
    return;
  }

  const fillEl = el.upSubmitBtn.querySelector('.btn-fill');
  const labelEl = el.upSubmitBtn.querySelector('.btn-label');
  const originalLabel = labelEl.textContent;
  el.upSubmitBtn.classList.add('is-loading');
  el.upSubmitBtn.disabled = true;
  fillEl.style.width = '5%';
  labelEl.textContent = 'Preparing…';

  try {
    let appId = el.existingAppSelect.value;
    if (state.uploadMode === 'new') {
      if (!el.upName.value.trim()) throw new Error('App name is required.');
      const created = await api('/api/admin/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: el.upName.value.trim(),
          platform: el.upPlatform.value,
          description: el.upDesc.value.trim(),
          tags: el.upTags.value,
          published: state.uploadPublished,
        }),
      });
      appId = created.app.id;

      const iconFile = el.upIcon.files?.[0];
      if (iconFile) {
        await uploadStream(
          `/api/admin/apps/${encodeURIComponent(appId)}/icon`,
          iconFile,
          { 'X-Filename': encodeURIComponent(iconFile.name) }
        ).catch(() => toast('Icon upload skipped', 'error'));
      }
    }

    await uploadStream(
      `/api/admin/apps/${encodeURIComponent(appId)}/versions`,
      state.selectedFile,
      {
        'Content-Type': 'application/octet-stream',
        'X-Filename': encodeURIComponent(state.selectedFile.name),
        'X-Version': encodeURIComponent(version),
        'X-Changelog': encodeURIComponent(el.upChangelog.value.trim()),
        'X-Set-Latest': 'true',
      },
      (loaded, total) => {
        const pct = Math.max(5, Math.round((loaded / total) * 100));
        fillEl.style.width = `${pct}%`;
        labelEl.textContent = pct >= 100 ? 'Saving…' : `${pct}%`;
      }
    );

    el.upSubmitBtn.classList.remove('is-loading');
    el.upSubmitBtn.classList.add('is-done');
    labelEl.textContent = 'Uploaded';
    toast('Build uploaded successfully', 'ok');
    await refreshAll(true);
    setTimeout(() => closeModal('uploadModal'), 350);
  } catch (err) {
    el.upError.textContent = err.message;
    el.upError.classList.remove('hidden');
  } finally {
    setTimeout(() => {
      el.upSubmitBtn.classList.remove('is-loading', 'is-done');
      el.upSubmitBtn.disabled = false;
      fillEl.style.width = '0%';
      labelEl.textContent = originalLabel;
    }, 650);
  }
});

// Global drag-and-drop when signed in
let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  if (el.consoleView.classList.contains('hidden')) return;
  if (!el.uploadModal.classList.contains('hidden')) return;
  if (!Array.from(e.dataTransfer?.types || []).includes('Files')) return;
  e.preventDefault();
  dragDepth += 1;
  el.dropOverlay.classList.remove('hidden');
});
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) el.dropOverlay.classList.add('hidden');
});
window.addEventListener('drop', (e) => {
  dragDepth = 0;
  el.dropOverlay.classList.add('hidden');
  if (el.consoleView.classList.contains('hidden') || !el.uploadModal.classList.contains('hidden')) return;
  const f = e.dataTransfer?.files?.[0];
  if (f) {
    e.preventDefault();
    openUpload({ mode: 'new', file: f });
  }
});

// ---------------------------------------------------------------------------
// Manage App Detail Modal + Hold-to-Confirm Delete
// ---------------------------------------------------------------------------
M.attachHoldConfirm(el.manageDeleteAppBtn, {
  label: 'Hold to delete app',
  holdingLabel: 'Deleting…',
  onConfirm: async () => {
    if (!state.activeAppId) return;
    try {
      await api(`/api/admin/apps/${encodeURIComponent(state.activeAppId)}`, { method: 'DELETE' });
      closeModal('detailModal');
      state.activeAppId = null;
      toast('App and all files deleted', 'ok');
      refreshAll(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  },
});

function openDetail(appId) {
  const app = state.apps.find((a) => a.id === appId);
  if (!app) return;
  state.activeAppId = appId;
  renderDetail(app);
  openModal('detailModal');
}

function renderDetail(app) {
  el.manageIcon.outerHTML = iconMarkup(app, 'app-icon-lg').replace('<div ', '<div id="manageIcon" ');
  el.manageIcon = document.getElementById('manageIcon');
  el.manageTitle.textContent = app.name;
  el.manageDesc.textContent = app.description || 'No description.';
  el.manageBadges.innerHTML = [
    `<span class="chip ${app.published ? 'chip-published' : 'chip-draft'}">${app.published ? 'Public' : 'Hidden draft'}</span>`,
    `<span class="chip">${esc(PLATFORM_LABEL[app.platform] || 'Other')}</span>`,
    ...(app.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`),
  ].join('');
  el.manageSummary.textContent = `${app.versionCount} build${app.versionCount === 1 ? '' : 's'} · ${M.formatBytes(app.totalSize)}`;

  el.manageVersionList.innerHTML = app.versions.length
    ? app.versions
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
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${!isLatest ? `<button type="button" class="btn btn-ghost btn-sm" data-set-latest="${esc(v.id)}">Set latest</button>` : ''}
                  <a href="${esc(v.downloadUrl)}" class="btn btn-secondary btn-sm" download>Download</a>
                  <button type="button" class="btn btn-sm" data-hold-del-ver="${esc(v.id)}">Hold to delete</button>
                </div>
              </div>
              <div class="version-meta">
                <span>${M.formatBytes(v.size)}</span>
                <span>${v.downloadCount} dl</span>
                <span>${relDate(v.uploadedAt)}</span>
              </div>
              ${v.changelog ? `<p class="version-notes">${esc(v.changelog)}</p>` : ''}
            </div>
          `;
        })
        .join('')
    : `<p class="muted" style="margin:0">No builds uploaded yet.</p>`;

  el.manageVersionList.querySelectorAll('[data-hold-del-ver]').forEach((btn) => {
    M.attachHoldConfirm(btn, {
      label: 'Hold to delete',
      holdingLabel: 'Removing…',
      onConfirm: async () => {
        try {
          await api(`/api/admin/apps/${encodeURIComponent(app.id)}/versions/${encodeURIComponent(btn.dataset.holdDelVer)}`, {
            method: 'DELETE',
          });
          toast('Version deleted', 'ok');
          refreshAll(true);
        } catch (err) {
          toast(err.message, 'error');
        }
      },
    });
  });
}

el.manageVersionList.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-set-latest]');
  if (!b || !state.activeAppId) return;
  try {
    await api(`/api/admin/apps/${encodeURIComponent(state.activeAppId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latestVersionId: b.dataset.setLatest }),
    });
    toast('Updated latest release', 'ok');
    refreshAll(true);
  } catch (err) {
    toast(err.message, 'error');
  }
});

el.manageNewVerBtn.addEventListener('click', () => openUpload({ mode: 'version', appId: state.activeAppId }));
el.manageCopyBtn.addEventListener('click', async () => {
  const url = `${location.origin}/api/public/apps/${encodeURIComponent(state.activeAppId)}/download`;
  try { await navigator.clipboard.writeText(url); } catch {}
  toast('Copied public download link', 'ok');
});

// Edit Modal
el.manageEditBtn.addEventListener('click', () => {
  const app = state.apps.find((a) => a.id === state.activeAppId);
  if (!app) return;
  el.edName.value = app.name;
  el.edPlatform.value = app.platform || 'other';
  el.edDesc.value = app.description || '';
  el.edTags.value = (app.tags || []).join(', ');
  el.edIconPreview.outerHTML = iconMarkup(app).replace('<div ', '<div id="edIconPreview" ');
  el.edIconPreview = document.getElementById('edIconPreview');
  el.edRemoveIconBtn.classList.toggle('hidden', !app.hasIcon);
  el.edError.classList.add('hidden');
  openModal('editModal');
});

el.edIconInput.addEventListener('change', async () => {
  const f = el.edIconInput.files?.[0];
  el.edIconInput.value = '';
  if (!f || !state.activeAppId) return;
  try {
    const res = await uploadStream(`/api/admin/apps/${encodeURIComponent(state.activeAppId)}/icon`, f, {
      'X-Filename': encodeURIComponent(f.name),
    });
    el.edIconPreview.outerHTML = iconMarkup(res.app).replace('<div ', '<div id="edIconPreview" ');
    el.edIconPreview = document.getElementById('edIconPreview');
    el.edRemoveIconBtn.classList.remove('hidden');
    toast('Icon updated', 'ok');
    refreshAll(true);
  } catch (err) {
    el.edError.textContent = err.message;
    el.edError.classList.remove('hidden');
  }
});

el.edRemoveIconBtn.addEventListener('click', async () => {
  if (!state.activeAppId) return;
  try {
    const res = await api(`/api/admin/apps/${encodeURIComponent(state.activeAppId)}/icon`, { method: 'DELETE' });
    el.edIconPreview.outerHTML = iconMarkup(res.app).replace('<div ', '<div id="edIconPreview" ');
    el.edIconPreview = document.getElementById('edIconPreview');
    el.edRemoveIconBtn.classList.add('hidden');
    toast('Icon removed', 'ok');
    refreshAll(true);
  } catch (err) {
    toast(err.message, 'error');
  }
});

el.editForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.edError.classList.add('hidden');
  try {
    await api(`/api/admin/apps/${encodeURIComponent(state.activeAppId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: el.edName.value.trim(),
        platform: el.edPlatform.value,
        description: el.edDesc.value.trim(),
        tags: el.edTags.value,
      }),
    });
    closeModal('editModal');
    toast('Changes saved', 'ok');
    refreshAll(true);
  } catch (err) {
    el.edError.textContent = err.message;
    el.edError.classList.remove('hidden');
  }
});

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
(async () => {
  M.bindMagneticButtons(document);
  const res = await fetch('/api/admin/status');
  const status = await res.json();
  if (status.authenticated) {
    await enterConsole();
  } else {
    showAuthView(status);
  }
})().catch((err) => toast(err.message, 'error'));
