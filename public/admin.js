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
  recordLoginIps: true,
  currentIp: '',
  loginIps: [],
  ipDevices: [],
  serverDiagnostics: null,
  ipFilter: '',
  editingIpId: null,
  editingDeviceIp: null,
  activityFilter: 'all',
  compareSnapA: '',
  compareSnapB: '',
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
  activityFilterSelect: document.getElementById('activityFilterSelect'),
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

  ipStatCurrent: document.getElementById('ipStatCurrent'),
  ipStatCurrentName: document.getElementById('ipStatCurrentName'),
  ipStatTotal: document.getElementById('ipStatTotal'),
  ipStatUnique: document.getElementById('ipStatUnique'),
  ipStatLast: document.getElementById('ipStatLast'),
  nameCurrentDeviceForm: document.getElementById('nameCurrentDeviceForm'),
  currentDeviceNameInput: document.getElementById('currentDeviceNameInput'),
  nameCurrentDeviceBtn: document.getElementById('nameCurrentDeviceBtn'),
  ipDevicesList: document.getElementById('ipDevicesList'),
  ipDevicesEmpty: document.getElementById('ipDevicesEmpty'),
  refreshDiagBtn: document.getElementById('refreshDiagBtn'),
  diagServerKv: document.getElementById('diagServerKv'),
  diagClientKv: document.getElementById('diagClientKv'),
  saveSnapshotForm: document.getElementById('saveSnapshotForm'),
  snapshotLabelInput: document.getElementById('snapshotLabelInput'),
  saveSnapshotBtn: document.getElementById('saveSnapshotBtn'),
  snapshotsPanel: document.getElementById('snapshotsPanel'),
  snapshotCompareWrap: document.getElementById('snapshotCompareWrap'),
  compareSnapA: document.getElementById('compareSnapA'),
  compareSnapB: document.getElementById('compareSnapB'),
  snapshotDiffOutput: document.getElementById('snapshotDiffOutput'),
  snapshotsList: document.getElementById('snapshotsList'),
  toggleRecordLoginIps: document.getElementById('toggleRecordLoginIps'),
  saveIpForm: document.getElementById('saveIpForm'),
  currentIpDisplay: document.getElementById('currentIpDisplay'),
  copyCurrentIpBtn: document.getElementById('copyCurrentIpBtn'),
  ipNoteInput: document.getElementById('ipNoteInput'),
  saveIpBtn: document.getElementById('saveIpBtn'),
  ipFilterInput: document.getElementById('ipFilterInput'),
  clearIpLogBtn: document.getElementById('clearIpLogBtn'),
  ipLogTable: document.getElementById('ipLogTable'),
  ipLogBody: document.getElementById('ipLogBody'),
  ipLogEmpty: document.getElementById('ipLogEmpty'),
  ipLogEmptyTitle: document.getElementById('ipLogEmptyTitle'),
  ipLogEmptyDesc: document.getElementById('ipLogEmptyDesc'),
  emptySaveIpBtn: document.getElementById('emptySaveIpBtn'),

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

function formatExactDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function summarizeDevice(ua) {
  const raw = String(ua || '').trim();
  if (!raw) return 'Unknown device';
  let browser = 'Browser';
  if (/Edg\//i.test(raw)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(raw)) browser = 'Opera';
  else if (/Firefox\//i.test(raw)) browser = 'Firefox';
  else if (/Chrome\//i.test(raw) && !/Chromium/i.test(raw)) browser = 'Chrome';
  else if (/Safari\//i.test(raw) && !/Chrome/i.test(raw)) browser = 'Safari';
  else if (/curl\//i.test(raw)) browser = 'curl';

  let os = '';
  if (/iPhone/i.test(raw)) os = 'iPhone';
  else if (/iPad/i.test(raw)) os = 'iPad';
  else if (/Android/i.test(raw)) os = 'Android';
  else if (/Windows/i.test(raw)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(raw)) os = 'macOS';
  else if (/Linux/i.test(raw)) os = 'Linux';

  return os ? `${browser} · ${os}` : browser;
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
  ['apps', 'server', 'settings', 'security', 'ips'].forEach((t) => {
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
  const currentDev = (ov.ipDevices || []).find((d) => d.ip === ov.currentIp);
  const kvs = [
    ['Storage backend', sv.storageType === 's3' ? `S3/R2 · ${sv.storageTarget}` : 'Local disk'],
    ['Path / target', sv.storageTarget],
    ['Your current IP', currentDev && currentDev.name ? `${currentDev.name} (${ov.currentIp})` : ov.currentIp || 'unknown'],
    ['Uptime', formatUptime(sv.uptimeSec)],
    ['Memory (RSS)', M.formatBytes(sv.rssBytes)],
    ['Node runtime', sv.nodeVersion],
    ['Max upload size', M.formatBytes(sv.maxFileBytes)],
  ];
  el.serverKvList.innerHTML = kvs
    .map(([k, v]) => `<div class="kv-item"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`)
    .join('');

  renderActivity(ov.activity || []);

  // Settings
  const st = ov.settings || {};
  el.setSiteTitle.value = st.siteTitle || 'Shelf';
  el.setSiteSubtitle.value = st.siteSubtitle || '';
  el.setOwnerLabel.value = st.ownerLabel || '';
  state.showDownloads = st.showDownloads !== false;
  state.showHearts = st.showHearts !== false;
  state.recordLoginIps = st.recordLoginIps !== false;
  el.toggleShowDownloads.classList.toggle('is-on', state.showDownloads);
  el.toggleShowHearts.classList.toggle('is-on', state.showHearts);
  el.toggleRecordLoginIps.classList.toggle('is-on', state.recordLoginIps);
  el.toggleRecordLoginIps.setAttribute('aria-pressed', String(state.recordLoginIps));

  // Devices, Diagnostics & Login IPs
  state.currentIp = ov.currentIp || 'unknown';
  state.loginIps = Array.isArray(ov.loginIps) ? ov.loginIps : [];
  state.ipDevices = Array.isArray(ov.ipDevices) ? ov.ipDevices : [];
  state.serverDiagnostics = ov.serverDiagnostics || null;
  renderDevicesSection();
  renderDiagnostics();
  renderSnapshots();
  renderIpLog();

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

el.copyShareUrlBtn.addEventListener('click', () => {
  const url = `${location.origin}/`;
  copyText(url, `Copied ${url}`);
});

// ---------------------------------------------------------------------------
// Activity Feed Filter (Server Tab)
// ---------------------------------------------------------------------------
const ACTIVITY_TYPE_LABEL = {
  auth: 'Auth',
  device: 'Device',
  upload: 'Upload',
  download: 'Download',
  heart: 'Favorite',
  edit: 'Edit',
  create: 'Create',
  visibility: 'Visibility',
  delete: 'Delete',
  settings: 'Settings',
};

function renderActivity(items) {
  const filter = state.activityFilter || 'all';
  const filtered =
    filter === 'all'
      ? items
      : items.filter((item) => {
          if (filter === 'edit') return item.type === 'edit' || item.type === 'create' || item.type === 'visibility';
          return item.type === filter;
        });

  el.activityList.innerHTML = filtered.length
    ? filtered
        .map((item) => {
          const badge = ACTIVITY_TYPE_LABEL[item.type] || item.type || 'Event';
          return `<div class="activity-item">
            <div class="activity-main">
              <span class="chip activity-chip">${esc(badge)}</span>
              <span>${esc(item.message)}</span>
            </div>
            <span class="activity-time" title="${esc(formatExactDate(item.at))}">${esc(relDate(item.at))}</span>
          </div>`;
        })
        .join('')
    : `<p class="muted" style="margin:8px 0">No matching activity recorded yet.</p>`;
}

el.activityFilterSelect.addEventListener('change', () => {
  state.activityFilter = el.activityFilterSelect.value;
  renderActivity(state.overview?.activity || []);
});

// ---------------------------------------------------------------------------
// Named Devices by IP & On-Demand Self-Diagnostics (Admin-only)
// ---------------------------------------------------------------------------
function getDeviceByIp(ip) {
  return (state.ipDevices || []).find((d) => d.ip === ip) || null;
}

function collectClientDiagnostics() {
  const nav = navigator || {};
  const scr = window.screen || {};
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection || null;
  let timezone = '';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    timezone = '';
  }
  const matchMediaSafe = (q) => {
    try {
      return Boolean(window.matchMedia && window.matchMedia(q).matches);
    } catch {
      return false;
    }
  };
  let pointerType = 'unknown';
  if (matchMediaSafe('(pointer: fine)')) pointerType = 'fine (mouse)';
  else if (matchMediaSafe('(pointer: coarse)')) pointerType = 'coarse (touch)';
  else if (matchMediaSafe('(pointer: none)')) pointerType = 'none';

  let displayMode = 'browser';
  if (matchMediaSafe('(display-mode: standalone)') || nav.standalone) displayMode = 'standalone (PWA)';
  else if (matchMediaSafe('(display-mode: fullscreen)')) displayMode = 'fullscreen';

  const connParts = [];
  if (conn) {
    if (conn.effectiveType) connParts.push(conn.effectiveType);
    if (Number.isFinite(conn.downlink)) connParts.push(`${conn.downlink} Mbps`);
    if (Number.isFinite(conn.rtt)) connParts.push(`${conn.rtt} ms RTT`);
    if (conn.saveData) connParts.push('save-data');
  }

  return {
    screen: `${scr.width || 0} × ${scr.height || 0}`,
    availScreen: `${scr.availWidth || 0} × ${scr.availHeight || 0}`,
    viewport: `${window.innerWidth || 0} × ${window.innerHeight || 0}`,
    devicePixelRatio: Number((window.devicePixelRatio || 1).toFixed(2)),
    colorDepth: Number(scr.colorDepth || 0),
    orientation: scr.orientation?.type || (window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait'),
    timezone,
    utcOffsetMin: -new Date().getTimezoneOffset(),
    language: nav.language || '',
    languages: Array.isArray(nav.languages) ? nav.languages.join(', ') : nav.language || '',
    platform: nav.userAgentData?.platform || nav.platform || '',
    vendor: nav.vendor || '',
    hardwareConcurrency: Number.isFinite(nav.hardwareConcurrency) ? nav.hardwareConcurrency : null,
    deviceMemoryGb: Number.isFinite(nav.deviceMemory) ? nav.deviceMemory : null,
    maxTouchPoints: Number.isFinite(nav.maxTouchPoints) ? nav.maxTouchPoints : 0,
    colorScheme: matchMediaSafe('(prefers-color-scheme: dark)') ? 'dark' : 'light',
    reducedMotion: matchMediaSafe('(prefers-reduced-motion: reduce)'),
    pointerType,
    displayMode,
    connection: connParts.join(' · ') || 'unavailable',
    cookiesEnabled: Boolean(nav.cookieEnabled),
    online: Boolean(nav.onLine),
  };
}

function renderDevicesSection() {
  const devices = state.ipDevices || [];
  const currentDev = getDeviceByIp(state.currentIp);
  if (document.activeElement !== el.currentDeviceNameInput) {
    el.currentDeviceNameInput.value = currentDev?.name || '';
  }

  if (devices.length === 0) {
    el.ipDevicesList.innerHTML = '';
    el.ipDevicesEmpty.classList.remove('hidden');
    return;
  }
  el.ipDevicesEmpty.classList.add('hidden');

  el.ipDevicesList.innerHTML = devices
    .map((dev) => {
      const isCurrent = Boolean(state.currentIp && dev.ip === state.currentIp);
      const isEditing = state.editingDeviceIp === dev.ip;
      const snapCount = Array.isArray(dev.snapshots) ? dev.snapshots.length : 0;

      const bodyHtml = isEditing
        ? `<form class="device-edit-form" data-dev-edit-form="${esc(dev.ip)}">
             <input type="text" class="ip-note-edit-input" data-dev-name-input maxlength="64" value="${esc(dev.name || '')}" placeholder="Computer name (e.g. Home PC, Phone)">
             <input type="text" class="ip-note-edit-input" data-dev-note-input maxlength="160" value="${esc(dev.note || '')}" placeholder="Optional note (e.g. Home Wi-Fi, VPN)">
             <div style="display:flex;gap:6px">
               <button type="submit" class="btn btn-primary btn-sm">Save</button>
               <button type="button" class="btn btn-ghost btn-sm" data-dev-cancel>Cancel</button>
             </div>
           </form>`
        : `<div class="device-card-head">
             <div>
               <div class="device-card-name">${esc(dev.name || 'Unnamed computer')}</div>
               <div class="device-card-ip mono">${esc(dev.ip)}</div>
             </div>
             ${isCurrent ? '<span class="chip chip-published">This computer</span>' : ''}
           </div>
           ${dev.note ? `<p class="device-card-note">${esc(dev.note)}</p>` : ''}
           <div class="device-card-meta mono">
             <span>${dev.loginCount || 0} login${dev.loginCount === 1 ? '' : 's'}</span>
             <span>·</span>
             <span>${snapCount} snapshot${snapCount === 1 ? '' : 's'}</span>
             <span>·</span>
             <span title="${esc(dev.lastUserAgent || '')}">${esc(summarizeDevice(dev.lastUserAgent))}</span>
           </div>
           <div class="device-card-meta mono">
             <span title="${esc(formatExactDate(dev.firstSeenAt))}">First ${esc(relDate(dev.firstSeenAt))}</span>
             <span>·</span>
             <span title="${esc(formatExactDate(dev.lastSeenAt))}">Last ${esc(relDate(dev.lastSeenAt))}</span>
           </div>
           <div class="device-card-actions">
             <button type="button" class="btn btn-secondary btn-sm" data-dev-edit="${esc(dev.ip)}">${dev.name ? 'Rename / Note' : 'Name computer'}</button>
             <button type="button" class="btn btn-ghost btn-sm" data-copy-ip="${esc(dev.ip)}">Copy IP</button>
             <button type="button" class="btn btn-ghost btn-sm" data-dev-delete="${esc(dev.ip)}" style="margin-left:auto">Remove</button>
           </div>`;

      return `<article class="device-card ${isCurrent ? 'is-current' : ''}">${bodyHtml}</article>`;
    })
    .join('');

  if (state.editingDeviceIp) {
    const form = el.ipDevicesList.querySelector(`[data-dev-edit-form="${CSS.escape(state.editingDeviceIp)}"]`);
    const nameInput = form?.querySelector('[data-dev-name-input]');
    if (nameInput) {
      nameInput.focus();
      nameInput.setSelectionRange(nameInput.value.length, nameInput.value.length);
    }
  }
}

function renderDiagnostics() {
  const srv = state.serverDiagnostics || {};
  const cli = collectClientDiagnostics();

  const serverRows = [
    ['Detected IP', srv.ip || state.currentIp || '—'],
    ['Protocol / HTTP', srv.protocol ? `${srv.protocol.toUpperCase()} / ${srv.httpVersion || '1.1'}` : '—'],
    ['Host', srv.host || location.host],
    ['Accept-Language', srv.acceptLanguage || '—'],
    ['Client Hint (UA)', srv.secChUa || 'not sent'],
    ['Client Hint (Platform)', [srv.secChUaPlatform, srv.secChUaPlatformVersion].filter(Boolean).join(' ') || 'not sent'],
    ['Client Hint (Arch / Model)', [srv.secChUaArch, srv.secChUaModel].filter(Boolean).join(' · ') || 'not sent'],
    ['Mobile Hint', srv.secChUaMobile || 'not sent'],
    ['DNT / GPC', `DNT=${srv.dnt || '—'} · GPC=${srv.gpc || '—'}`],
    ...(srv.cfCountry ? [['Cloudflare Country', srv.cfCountry]] : []),
    ['User-Agent', srv.userAgent || navigator.userAgent || '—'],
  ];

  const clientRows = [
    ['Screen / Available', `${cli.screen} (avail ${cli.availScreen})`],
    ['Viewport / DPR', `${cli.viewport} · ${cli.devicePixelRatio}x`],
    ['Color Depth / Orient', `${cli.colorDepth}-bit · ${cli.orientation}`],
    ['Timezone', `${cli.timezone || '—'} (UTC${cli.utcOffsetMin >= 0 ? '+' : ''}${(cli.utcOffsetMin / 60).toFixed(1).replace(/\.0$/, '')})`],
    ['Languages', cli.languages || cli.language || '—'],
    ['Platform / Vendor', [cli.platform, cli.vendor].filter(Boolean).join(' · ') || '—'],
    ['CPU Cores / Memory', `${cli.hardwareConcurrency ?? '—'} cores · ${cli.deviceMemoryGb ? `${cli.deviceMemoryGb} GB` : '—'}`],
    ['Touch Points / Pointer', `${cli.maxTouchPoints} pts · ${cli.pointerType}`],
    ['Color Scheme / Motion', `${cli.colorScheme} · reduced-motion=${cli.reducedMotion ? 'yes' : 'no'}`],
    ['Display Mode', cli.displayMode],
    ['Network Info', cli.connection],
    ['Cookies / Online', `cookies=${cli.cookiesEnabled ? 'yes' : 'no'} · online=${cli.online ? 'yes' : 'no'}`],
  ];

  el.diagServerKv.innerHTML = serverRows
    .map(([k, v]) => `<div class="kv-item"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`)
    .join('');
  el.diagClientKv.innerHTML = clientRows
    .map(([k, v]) => `<div class="kv-item"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`)
    .join('');
}

function getAllSnapshots() {
  const flat = [];
  for (const dev of state.ipDevices || []) {
    for (const snap of dev.snapshots || []) {
      flat.push({
        ...snap,
        deviceIp: dev.ip,
        deviceName: dev.name || dev.ip,
      });
    }
  }
  flat.sort((a, b) => (b.capturedAt || '').localeCompare(a.capturedAt || ''));
  return flat;
}

const COMPARE_FIELDS = [
  ['IP Address', (s) => s.server?.ip || s.deviceIp || '—'],
  ['User-Agent', (s) => s.server?.userAgent || '—'],
  ['Accept-Language', (s) => s.server?.acceptLanguage || '—'],
  ['Client Hint (UA)', (s) => s.server?.secChUa || 'not sent'],
  ['Client Hint (Platform)', (s) => [s.server?.secChUaPlatform, s.server?.secChUaPlatformVersion].filter(Boolean).join(' ') || 'not sent'],
  ['Screen', (s) => s.client?.screen || '—'],
  ['Viewport', (s) => s.client?.viewport || '—'],
  ['Pixel Ratio (DPR)', (s) => (s.client?.devicePixelRatio != null ? `${s.client.devicePixelRatio}x` : '—')],
  ['Timezone', (s) => s.client?.timezone || '—'],
  ['Languages', (s) => s.client?.languages || s.client?.language || '—'],
  ['Platform', (s) => s.client?.platform || '—'],
  ['CPU Cores', (s) => (s.client?.hardwareConcurrency != null ? String(s.client.hardwareConcurrency) : '—')],
  ['Device Memory', (s) => (s.client?.deviceMemoryGb != null ? `${s.client.deviceMemoryGb} GB` : '—')],
  ['Max Touch Points', (s) => (s.client?.maxTouchPoints != null ? String(s.client.maxTouchPoints) : '—')],
  ['Pointer Type', (s) => s.client?.pointerType || '—'],
  ['Color Scheme', (s) => s.client?.colorScheme || '—'],
  ['Display Mode', (s) => s.client?.displayMode || '—'],
  ['Network Info', (s) => s.client?.connection || '—'],
  ['DNT / GPC', (s) => `DNT=${s.server?.dnt || '—'} · GPC=${s.server?.gpc || '—'}`],
];

function renderSnapshotDiff(allSnaps) {
  if (allSnaps.length < 2) {
    el.snapshotCompareWrap.classList.add('hidden');
    return;
  }
  el.snapshotCompareWrap.classList.remove('hidden');

  const optionMarkup = allSnaps
    .map((s) => {
      const title = `${s.deviceName}${s.label ? ` · ${s.label}` : ''} (${relDate(s.capturedAt)})`;
      return `<option value="${esc(s.id)}">${esc(title)}</option>`;
    })
    .join('');

  el.compareSnapA.innerHTML = optionMarkup;
  el.compareSnapB.innerHTML = optionMarkup;

  if (!allSnaps.some((s) => s.id === state.compareSnapA)) state.compareSnapA = allSnaps[0].id;
  if (!allSnaps.some((s) => s.id === state.compareSnapB)) state.compareSnapB = allSnaps[1].id;
  el.compareSnapA.value = state.compareSnapA;
  el.compareSnapB.value = state.compareSnapB;

  const snapA = allSnaps.find((s) => s.id === state.compareSnapA);
  const snapB = allSnaps.find((s) => s.id === state.compareSnapB);
  if (!snapA || !snapB) return;

  const diffs = COMPARE_FIELDS.map(([label, getter]) => ({
    label,
    a: String(getter(snapA)),
    b: String(getter(snapB)),
  })).filter((row) => row.a !== row.b);

  if (diffs.length === 0) {
    el.snapshotDiffOutput.innerHTML = `<p class="muted" style="margin:6px 0 0;font-size:12.5px">All ${COMPARE_FIELDS.length} inspected fields are identical between these two snapshots.</p>`;
    return;
  }

  el.snapshotDiffOutput.innerHTML = `
    <div class="muted mono" style="font-size:11.5px;margin-bottom:8px">${diffs.length} of ${COMPARE_FIELDS.length} fields differ</div>
    <div class="table-scroll">
      <table class="admin-app-table diff-table">
        <thead>
          <tr><th>Field</th><th>Snapshot A</th><th>Snapshot B</th></tr>
        </thead>
        <tbody>
          ${diffs
            .map(
              (r) => `<tr>
                <td class="mono" style="font-size:11.5px;white-space:nowrap">${esc(r.label)}</td>
                <td class="mono diff-val">${esc(r.a)}</td>
                <td class="mono diff-val">${esc(r.b)}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderSnapshots() {
  const allSnaps = getAllSnapshots();
  el.snapshotsPanel.classList.toggle('hidden', allSnaps.length === 0);
  if (allSnaps.length === 0) {
    el.snapshotsList.innerHTML = '';
    el.snapshotCompareWrap.classList.add('hidden');
    return;
  }

  renderSnapshotDiff(allSnaps);

  el.snapshotsList.innerHTML = allSnaps
    .map((snap) => {
      const cli = snap.client || {};
      const srv = snap.server || {};
      const chips = [
        cli.screen ? `${cli.screen}` : null,
        cli.devicePixelRatio ? `${cli.devicePixelRatio}x` : null,
        cli.timezone || null,
        cli.colorScheme ? `${cli.colorScheme} mode` : null,
        cli.displayMode && cli.displayMode !== 'browser' ? cli.displayMode : null,
      ].filter(Boolean);

      return `
        <div class="snapshot-row">
          <div class="snapshot-top">
            <div class="snapshot-title-group">
              <strong>${esc(snap.deviceName)}</strong>
              <span class="mono muted" style="font-size:11.5px">(${esc(snap.deviceIp)})</span>
              ${snap.label ? `<span class="chip chip-published">${esc(snap.label)}</span>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <span class="mono muted" style="font-size:11.5px" title="${esc(formatExactDate(snap.capturedAt))}">${esc(relDate(snap.capturedAt))}</span>
              <button type="button" class="btn btn-ghost btn-sm" data-del-snap-ip="${esc(snap.deviceIp)}" data-del-snap-id="${esc(snap.id)}">Remove</button>
            </div>
          </div>
          <div class="tags-row">
            <span class="chip">${esc(summarizeDevice(srv.userAgent))}</span>
            ${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}
          </div>
          <details class="snapshot-details">
            <summary class="mono muted" style="font-size:11.5px;cursor:pointer">Inspect raw snapshot JSON</summary>
            <pre class="snapshot-pre">${esc(JSON.stringify({ server: srv, client: cli }, null, 2))}</pre>
          </details>
        </div>
      `;
    })
    .join('');
}

el.nameCurrentDeviceForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.currentIp) return;
  const name = el.currentDeviceNameInput.value.trim();
  el.nameCurrentDeviceBtn.disabled = true;
  try {
    const res = await api(`/api/admin/devices/${encodeURIComponent(state.currentIp)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    state.ipDevices = res.ipDevices || state.ipDevices;
    renderDevicesSection();
    renderSnapshots();
    renderIpLog();
    toast(name ? `Named this computer "${name}"` : 'Cleared computer name', 'ok');
    refreshAll(false);
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    el.nameCurrentDeviceBtn.disabled = false;
  }
});

el.ipDevicesList.addEventListener('click', async (e) => {
  const copyBtn = e.target.closest('[data-copy-ip]');
  if (copyBtn) {
    copyText(copyBtn.dataset.copyIp, `Copied ${copyBtn.dataset.copyIp}`);
    return;
  }
  const editBtn = e.target.closest('[data-dev-edit]');
  if (editBtn) {
    state.editingDeviceIp = editBtn.dataset.devEdit;
    renderDevicesSection();
    return;
  }
  if (e.target.closest('[data-dev-cancel]')) {
    state.editingDeviceIp = null;
    renderDevicesSection();
    return;
  }
  const delBtn = e.target.closest('[data-dev-delete]');
  if (delBtn) {
    const ipToDel = delBtn.dataset.devDelete;
    delBtn.disabled = true;
    try {
      const res = await api(`/api/admin/devices/${encodeURIComponent(ipToDel)}`, { method: 'DELETE' });
      state.ipDevices = res.ipDevices || state.ipDevices.filter((d) => d.ip !== ipToDel);
      if (state.editingDeviceIp === ipToDel) state.editingDeviceIp = null;
      renderDevicesSection();
      renderSnapshots();
      renderIpLog();
      toast('Computer record removed', 'ok');
      refreshAll(false);
    } catch (err) {
      delBtn.disabled = false;
      toast(err.message, 'error');
    }
  }
});

el.ipDevicesList.addEventListener('submit', async (e) => {
  const form = e.target.closest('[data-dev-edit-form]');
  if (!form) return;
  e.preventDefault();
  const targetIp = form.dataset.devEditForm;
  const name = form.querySelector('[data-dev-name-input]').value.trim();
  const note = form.querySelector('[data-dev-note-input]').value.trim();
  try {
    const res = await api(`/api/admin/devices/${encodeURIComponent(targetIp)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, note }),
    });
    state.ipDevices = res.ipDevices || state.ipDevices;
    state.editingDeviceIp = null;
    renderDevicesSection();
    renderSnapshots();
    renderIpLog();
    toast(name ? `Saved "${name}"` : 'Device details updated', 'ok');
    refreshAll(false);
  } catch (err) {
    toast(err.message, 'error');
  }
});

el.refreshDiagBtn.addEventListener('click', async () => {
  el.refreshDiagBtn.disabled = true;
  try {
    const res = await api('/api/admin/diagnostics');
    state.serverDiagnostics = res.server || state.serverDiagnostics;
    renderDiagnostics();
    toast('Diagnostics readout refreshed', 'ok');
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    el.refreshDiagBtn.disabled = false;
  }
});

el.saveSnapshotForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.saveSnapshotBtn.disabled = true;
  try {
    const res = await api('/api/admin/devices/snapshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: el.snapshotLabelInput.value.trim(),
        client: collectClientDiagnostics(),
      }),
    });
    el.snapshotLabelInput.value = '';
    state.ipDevices = res.ipDevices || state.ipDevices;
    renderDevicesSection();
    renderSnapshots();
    renderIpLog();
    toast('Diagnostics snapshot saved', 'ok');
    refreshAll(false);
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    el.saveSnapshotBtn.disabled = false;
  }
});

el.compareSnapA.addEventListener('change', () => {
  state.compareSnapA = el.compareSnapA.value;
  renderSnapshotDiff(getAllSnapshots());
});
el.compareSnapB.addEventListener('change', () => {
  state.compareSnapB = el.compareSnapB.value;
  renderSnapshotDiff(getAllSnapshots());
});

el.snapshotsList.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-del-snap-id]');
  if (!btn) return;
  const targetIp = btn.dataset.delSnapIp;
  const snapId = btn.dataset.delSnapId;
  btn.disabled = true;
  try {
    const res = await api(
      `/api/admin/devices/${encodeURIComponent(targetIp)}/snapshots/${encodeURIComponent(snapId)}`,
      { method: 'DELETE' }
    );
    state.ipDevices = res.ipDevices || state.ipDevices;
    renderDevicesSection();
    renderSnapshots();
    renderIpLog();
    toast('Snapshot removed', 'ok');
    refreshAll(false);
  } catch (err) {
    btn.disabled = false;
    toast(err.message, 'error');
  }
});

// ---------------------------------------------------------------------------
// Login IP Log
// ---------------------------------------------------------------------------
const IP_SOURCE_LABEL = {
  login: 'Sign-in',
  setup: 'Setup',
  manual: 'Saved',
};

function renderIpLog() {
  const all = state.loginIps || [];
  const devices = state.ipDevices || [];
  const namedCount = devices.filter((d) => Boolean(d.name)).length;
  const totalSnapshots = devices.reduce((sum, d) => sum + (Array.isArray(d.snapshots) ? d.snapshots.length : 0), 0);
  const currentDev = getDeviceByIp(state.currentIp);

  el.ipStatCurrent.textContent = state.currentIp || '—';
  el.ipStatCurrent.title = state.currentIp || '';
  el.ipStatCurrentName.textContent = currentDev?.name || 'Unnamed computer';
  el.currentIpDisplay.textContent = currentDev?.name ? `${currentDev.name} · ${state.currentIp}` : state.currentIp || '—';
  el.ipStatUnique.textContent = `${namedCount} / ${devices.length}`;
  el.ipStatTotal.textContent = String(all.length);
  el.ipStatLast.textContent = String(totalSnapshots);
  el.clearIpLogBtn.disabled = all.length === 0;

  const q = state.ipFilter.trim().toLowerCase();
  const filtered = q
    ? all.filter((entry) => {
        const device = summarizeDevice(entry.userAgent).toLowerCase();
        const namedDev = (getDeviceByIp(entry.ip)?.name || '').toLowerCase();
        return (
          entry.ip.toLowerCase().includes(q) ||
          namedDev.includes(q) ||
          (entry.note || '').toLowerCase().includes(q) ||
          (IP_SOURCE_LABEL[entry.source] || entry.source || '').toLowerCase().includes(q) ||
          device.includes(q) ||
          (entry.userAgent || '').toLowerCase().includes(q)
        );
      })
    : all;

  if (filtered.length === 0) {
    el.ipLogBody.innerHTML = '';
    el.ipLogTable.classList.add('hidden');
    el.ipLogEmpty.classList.remove('hidden');
    if (all.length > 0 && q) {
      el.ipLogEmptyTitle.textContent = 'No matching IP records';
      el.ipLogEmptyDesc.textContent = 'Try clearing your filter query to view all stored login IPs.';
      el.emptySaveIpBtn.classList.add('hidden');
    } else {
      el.ipLogEmptyTitle.textContent = 'No login IPs stored yet';
      el.ipLogEmptyDesc.textContent = 'Future sign-ins will be saved here automatically, or you can store your current IP right now.';
      el.emptySaveIpBtn.classList.remove('hidden');
    }
    return;
  }

  el.ipLogTable.classList.remove('hidden');
  el.ipLogEmpty.classList.add('hidden');

  el.ipLogBody.innerHTML = filtered
    .map((entry) => {
      const isCurrent = Boolean(state.currentIp && entry.ip === state.currentIp);
      const isEditing = state.editingIpId === entry.id;
      const devRecord = getDeviceByIp(entry.ip);
      const srcLabel = IP_SOURCE_LABEL[entry.source] || 'Sign-in';
      const srcClass = entry.source === 'manual' ? 'chip' : 'chip chip-published';
      const noteCell = isEditing
        ? `<div class="ip-note-inline">
             <input type="text" class="ip-note-edit-input" data-ip-note-input="${esc(entry.id)}" maxlength="120" value="${esc(entry.note || '')}" placeholder="Add label or note…">
             <button type="button" class="btn btn-primary btn-sm" data-ip-note-save="${esc(entry.id)}">Save</button>
             <button type="button" class="btn btn-ghost btn-sm" data-ip-note-cancel>Cancel</button>
           </div>`
        : `<button type="button" class="ip-note-btn ${entry.note ? '' : 'is-empty'}" data-ip-note-edit="${esc(entry.id)}" title="Click to edit note">${esc(entry.note || 'Add note…')}</button>`;

      return `
        <tr>
          <td>
            <div style="display:flex;flex-direction:column;gap:3px">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                ${devRecord?.name ? `<span style="font-weight:600">${esc(devRecord.name)}</span>` : ''}
                <span class="mono" style="font-weight:${devRecord?.name ? '400' : '600'};font-size:${devRecord?.name ? '12px' : '13px'};color:${devRecord?.name ? 'var(--ink-2)' : 'var(--ink)'}">${esc(entry.ip)}</span>
                ${isCurrent ? '<span class="chip chip-published">Current</span>' : ''}
              </div>
            </div>
          </td>
          <td><span class="${srcClass}">${esc(srcLabel)}</span></td>
          <td>${noteCell}</td>
          <td title="${esc(entry.userAgent || '')}"><span class="muted" style="font-size:12.5px">${esc(summarizeDevice(entry.userAgent))}</span></td>
          <td class="mono muted" style="font-size:12px;white-space:nowrap" title="${esc(formatExactDate(entry.at))}">${esc(relDate(entry.at))}</td>
          <td style="text-align:right;white-space:nowrap">
            <div style="display:inline-flex;gap:6px;align-items:center">
              <button type="button" class="btn btn-secondary btn-sm" data-copy-ip="${esc(entry.ip)}">Copy</button>
              <button type="button" class="btn btn-ghost btn-sm" data-del-ip="${esc(entry.id)}" title="Remove entry">Remove</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  if (state.editingIpId) {
    const input = el.ipLogBody.querySelector(`[data-ip-note-input="${CSS.escape(state.editingIpId)}"]`);
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }
}

async function storeCurrentIp(note = '') {
  el.saveIpBtn.disabled = true;
  try {
    const res = await api('/api/admin/login-ips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
    el.ipNoteInput.value = '';
    state.currentIp = res.currentIp || state.currentIp;
    state.loginIps = res.entries || state.loginIps;
    if (res.ipDevices) state.ipDevices = res.ipDevices;
    renderDevicesSection();
    renderIpLog();
    toast(`Stored IP ${res.entry?.ip || state.currentIp}`, 'ok');
    refreshAll(false);
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    el.saveIpBtn.disabled = false;
  }
}

el.saveIpForm.addEventListener('submit', (e) => {
  e.preventDefault();
  storeCurrentIp(el.ipNoteInput.value.trim());
});

el.emptySaveIpBtn.addEventListener('click', () => {
  storeCurrentIp('');
});

el.copyCurrentIpBtn.addEventListener('click', () => {
  if (!state.currentIp) return;
  copyText(state.currentIp, `Copied ${state.currentIp}`);
});

el.toggleRecordLoginIps.addEventListener('click', async () => {
  const next = !state.recordLoginIps;
  state.recordLoginIps = next;
  M.animateSquashToggle(el.toggleRecordLoginIps, next);
  try {
    await api('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recordLoginIps: next }),
    });
    toast(next ? 'Auto-recording login IPs enabled' : 'Auto-recording login IPs paused', 'ok');
  } catch (err) {
    state.recordLoginIps = !next;
    M.animateSquashToggle(el.toggleRecordLoginIps, !next);
    toast(err.message, 'error');
  }
});

el.ipFilterInput.addEventListener('input', () => {
  state.ipFilter = el.ipFilterInput.value;
  renderIpLog();
});

async function saveEditedIpNote(id) {
  const input = el.ipLogBody.querySelector(`[data-ip-note-input="${CSS.escape(id)}"]`);
  if (!input) return;
  const note = input.value.trim();
  try {
    const res = await api(`/api/admin/login-ips/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
    const entry = state.loginIps.find((item) => item.id === id);
    if (entry && res.entry) entry.note = res.entry.note;
    state.editingIpId = null;
    renderIpLog();
    toast('Note updated', 'ok');
  } catch (err) {
    toast(err.message, 'error');
  }
}

el.ipLogBody.addEventListener('click', async (e) => {
  const copyBtn = e.target.closest('[data-copy-ip]');
  if (copyBtn) {
    copyText(copyBtn.dataset.copyIp, `Copied ${copyBtn.dataset.copyIp}`);
    return;
  }

  const editBtn = e.target.closest('[data-ip-note-edit]');
  if (editBtn) {
    state.editingIpId = editBtn.dataset.ipNoteEdit;
    renderIpLog();
    return;
  }

  const saveBtn = e.target.closest('[data-ip-note-save]');
  if (saveBtn) {
    saveEditedIpNote(saveBtn.dataset.ipNoteSave);
    return;
  }

  if (e.target.closest('[data-ip-note-cancel]')) {
    state.editingIpId = null;
    renderIpLog();
    return;
  }

  const delBtn = e.target.closest('[data-del-ip]');
  if (delBtn) {
    const id = delBtn.dataset.delIp;
    delBtn.disabled = true;
    try {
      await api(`/api/admin/login-ips/${encodeURIComponent(id)}`, { method: 'DELETE' });
      state.loginIps = state.loginIps.filter((item) => item.id !== id);
      if (state.editingIpId === id) state.editingIpId = null;
      renderIpLog();
      toast('IP record removed', 'ok');
    } catch (err) {
      delBtn.disabled = false;
      toast(err.message, 'error');
    }
  }
});

el.ipLogBody.addEventListener('keydown', (e) => {
  const input = e.target.closest('[data-ip-note-input]');
  if (!input) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    saveEditedIpNote(input.dataset.ipNoteInput);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    state.editingIpId = null;
    renderIpLog();
  }
});

M.attachHoldConfirm(el.clearIpLogBtn, {
  label: 'Hold to clear log',
  holdingLabel: 'Clearing…',
  onConfirm: async () => {
    try {
      await api('/api/admin/login-ips', { method: 'DELETE' });
      state.loginIps = [];
      state.editingIpId = null;
      renderIpLog();
      toast('Cleared login IP history', 'ok');
      refreshAll(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  },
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
