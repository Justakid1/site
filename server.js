'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');
const { createS3StoreFromEnv } = require('./s3-store');

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT_DIR, 'data'));
const FILES_DIR = path.join(DATA_DIR, 'files');
const ICONS_DIR = path.join(DATA_DIR, 'icons');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const ARGS = process.argv.slice(2);
const IS_PROD = process.env.NODE_ENV === 'production';
const LAN_MODE = ARGS.includes('--lan') || process.env.HOST === '0.0.0.0';
const HOST = process.env.HOST || (LAN_MODE || IS_PROD ? '0.0.0.0' : '127.0.0.1');
const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
const ENV_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

const SESSION_COOKIE = 'shelf_sid';
const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const LOGIN_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const LOGIN_MAX_FAILS = 5;

const MAX_JSON_BYTES = 1024 * 1024; // 1 MB
const MAX_ICON_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_APP_FILE_BYTES = Number.parseInt(process.env.MAX_FILE_BYTES || '', 10) || 10 * 1024 * 1024 * 1024; // 10 GB
const MAX_ACTIVITY_ENTRIES = 200;
const MAX_LOGIN_IP_ENTRIES = 250;
const MAX_IP_DEVICES = 100;
const MAX_DEVICE_SNAPSHOTS = 12;

const ALLOWED_ORIGINS = new Set(
  String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
);

const s3Store = createS3StoreFromEnv();

const VALID_PLATFORMS = new Set([
  'android',
  'windows',
  'macos',
  'linux',
  'ios',
  'web',
  'other',
]);

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const DOWNLOAD_MIME = {
  '.apk': 'application/vnd.android.package-archive',
  '.aab': 'application/octet-stream',
  '.ipa': 'application/octet-stream',
  '.exe': 'application/vnd.microsoft.portable-executable',
  '.msi': 'application/x-msi',
  '.msix': 'application/msix',
  '.dmg': 'application/x-apple-diskimage',
  '.pkg': 'application/octet-stream',
  '.deb': 'application/vnd.debian.binary-package',
  '.rpm': 'application/x-rpm',
  '.appimage': 'application/octet-stream',
  '.zip': 'application/zip',
  '.tar': 'application/x-tar',
  '.gz': 'application/gzip',
  '.tgz': 'application/gzip',
  '.7z': 'application/x-7z-compressed',
  '.rar': 'application/vnd.rar',
  '.jar': 'application/java-archive',
};

const ICON_EXT_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
};

const DEFAULT_SETTINGS = {
  siteTitle: 'Shelf',
  siteSubtitle: 'Personal software builds, ready to download.',
  ownerLabel: 'Private archive',
  showDownloads: true,
  showHearts: true,
  recordLoginIps: true,
};

// ---------------------------------------------------------------------------
// Storage Initialization & Database
// ---------------------------------------------------------------------------
fs.mkdirSync(FILES_DIR, { recursive: true });
fs.mkdirSync(ICONS_DIR, { recursive: true });

function defaultDb() {
  return {
    schemaVersion: 2,
    settings: { ...DEFAULT_SETTINGS },
    auth: {
      passwordHash: null,
      sessions: [],
    },
    activity: [],
    loginIps: [],
    ipDevices: [],
    apps: [],
  };
}

function sanitizeClientDiagnostics(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const str = (v, max = 120) => (v === undefined || v === null ? '' : String(v).trim().slice(0, max));
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
  const bool = (v) => (typeof v === 'boolean' ? v : null);
  return {
    screen: str(raw.screen, 32),
    availScreen: str(raw.availScreen, 32),
    viewport: str(raw.viewport, 32),
    devicePixelRatio: num(raw.devicePixelRatio),
    colorDepth: num(raw.colorDepth),
    orientation: str(raw.orientation, 32),
    timezone: str(raw.timezone, 64),
    utcOffsetMin: num(raw.utcOffsetMin),
    language: str(raw.language, 32),
    languages: str(raw.languages, 120),
    platform: str(raw.platform, 64),
    vendor: str(raw.vendor, 64),
    hardwareConcurrency: num(raw.hardwareConcurrency),
    deviceMemoryGb: num(raw.deviceMemoryGb),
    maxTouchPoints: num(raw.maxTouchPoints),
    colorScheme: str(raw.colorScheme, 16),
    reducedMotion: bool(raw.reducedMotion),
    pointerType: str(raw.pointerType, 24),
    displayMode: str(raw.displayMode, 24),
    connection: str(raw.connection, 80),
    cookiesEnabled: bool(raw.cookiesEnabled),
    online: bool(raw.online),
  };
}

function sanitizeServerDiagnostics(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const str = (v, max = 160) => (v === undefined || v === null ? '' : String(v).trim().slice(0, max));
  return {
    ip: str(raw.ip, 64),
    protocol: str(raw.protocol, 16),
    httpVersion: str(raw.httpVersion, 16),
    host: str(raw.host, 120),
    userAgent: str(raw.userAgent, 240),
    acceptLanguage: str(raw.acceptLanguage, 120),
    secChUa: str(raw.secChUa, 160),
    secChUaPlatform: str(raw.secChUaPlatform, 64),
    secChUaPlatformVersion: str(raw.secChUaPlatformVersion, 64),
    secChUaMobile: str(raw.secChUaMobile, 16),
    secChUaArch: str(raw.secChUaArch, 48),
    secChUaModel: str(raw.secChUaModel, 80),
    dnt: str(raw.dnt, 16),
    gpc: str(raw.gpc, 16),
    cfCountry: str(raw.cfCountry, 16),
    observedAt: str(raw.observedAt, 40),
  };
}

function normalizeDb(parsed) {
  const base = defaultDb();
  if (!parsed || typeof parsed !== 'object') return base;
  const settings = { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) };
  const auth = {
    passwordHash: parsed.auth && typeof parsed.auth.passwordHash === 'string' ? parsed.auth.passwordHash : null,
    sessions: parsed.auth && Array.isArray(parsed.auth.sessions) ? parsed.auth.sessions : [],
  };
  const activity = Array.isArray(parsed.activity) ? parsed.activity.slice(0, MAX_ACTIVITY_ENTRIES) : [];
  const loginIps = Array.isArray(parsed.loginIps)
    ? parsed.loginIps
        .filter((entry) => entry && typeof entry === 'object' && typeof entry.ip === 'string')
        .slice(0, MAX_LOGIN_IP_ENTRIES)
        .map((entry) => ({
          id: typeof entry.id === 'string' && entry.id ? entry.id : crypto.randomUUID(),
          ip: String(entry.ip).trim().slice(0, 64) || 'unknown',
          at: typeof entry.at === 'string' && entry.at ? entry.at : new Date().toISOString(),
          source: ['login', 'setup', 'manual'].includes(entry.source) ? entry.source : 'login',
          note: typeof entry.note === 'string' ? entry.note.slice(0, 120) : '',
          userAgent: typeof entry.userAgent === 'string' ? entry.userAgent.slice(0, 200) : '',
        }))
    : [];

  const deviceMap = new Map();
  if (Array.isArray(parsed.ipDevices)) {
    for (const dev of parsed.ipDevices) {
      if (!dev || typeof dev !== 'object' || typeof dev.ip !== 'string') continue;
      const ipKey = String(dev.ip).trim().slice(0, 64);
      if (!ipKey || deviceMap.has(ipKey)) continue;
      const nowIso = new Date().toISOString();
      const snapshots = Array.isArray(dev.snapshots)
        ? dev.snapshots
            .filter((s) => s && typeof s === 'object')
            .slice(0, MAX_DEVICE_SNAPSHOTS)
            .map((s) => ({
              id: typeof s.id === 'string' && s.id ? s.id : crypto.randomUUID(),
              capturedAt: typeof s.capturedAt === 'string' && s.capturedAt ? s.capturedAt : nowIso,
              label: typeof s.label === 'string' ? s.label.slice(0, 80) : '',
              server: sanitizeServerDiagnostics(s.server),
              client: sanitizeClientDiagnostics(s.client),
            }))
        : [];
      deviceMap.set(ipKey, {
        ip: ipKey,
        name: typeof dev.name === 'string' ? dev.name.trim().slice(0, 64) : '',
        note: typeof dev.note === 'string' ? dev.note.trim().slice(0, 160) : '',
        firstSeenAt: typeof dev.firstSeenAt === 'string' && dev.firstSeenAt ? dev.firstSeenAt : nowIso,
        lastSeenAt: typeof dev.lastSeenAt === 'string' && dev.lastSeenAt ? dev.lastSeenAt : nowIso,
        loginCount: Number.isFinite(dev.loginCount) && dev.loginCount >= 0 ? Math.floor(dev.loginCount) : 0,
        lastUserAgent: typeof dev.lastUserAgent === 'string' ? dev.lastUserAgent.slice(0, 200) : '',
        snapshots,
      });
    }
  }
  for (const entry of loginIps) {
    if (!deviceMap.has(entry.ip)) {
      deviceMap.set(entry.ip, {
        ip: entry.ip,
        name: '',
        note: '',
        firstSeenAt: entry.at,
        lastSeenAt: entry.at,
        loginCount: 1,
        lastUserAgent: entry.userAgent || '',
        snapshots: [],
      });
    }
  }
  const ipDevices = [...deviceMap.values()]
    .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
    .slice(0, MAX_IP_DEVICES);

  const apps = Array.isArray(parsed.apps)
    ? parsed.apps.map((app) => ({
        ...app,
        published: app.published !== false,
        likes: Number.isFinite(app.likes) && app.likes >= 0 ? app.likes : 0,
        versions: Array.isArray(app.versions) ? app.versions : [],
        tags: Array.isArray(app.tags) ? app.tags : [],
      }))
    : [];
  return { schemaVersion: 2, settings, auth, activity, loginIps, ipDevices, apps };
}

let db = defaultDb();
let s3WriteChain = Promise.resolve();

async function initDb() {
  if (s3Store) {
    try {
      const remoteText = await s3Store.getText('db.json');
      if (remoteText) {
        db = normalizeDb(JSON.parse(remoteText));
        console.log(`[shelf] Loaded database from S3/R2 bucket "${s3Store.bucket}"`);
      } else {
        db = defaultDb();
        await saveDb();
        console.log(`[shelf] Initialized new database in S3/R2 bucket "${s3Store.bucket}"`);
      }
      return;
    } catch (err) {
      console.error('[shelf] Failed to load db.json from S3/R2:', err.message);
      throw err;
    }
  }

  if (!fs.existsSync(DB_PATH)) {
    db = defaultDb();
    return;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    db = normalizeDb(JSON.parse(raw));
  } catch (err) {
    const backupPath = `${DB_PATH}.corrupt-${Date.now()}`;
    try {
      fs.copyFileSync(DB_PATH, backupPath);
    } catch {
      // ignore backup error
    }
    console.error(`[shelf] Failed to parse db.json, backed up to ${backupPath}:`, err.message);
    db = defaultDb();
  }
}

function saveDbLocal() {
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function saveDb() {
  if (s3Store) {
    const snapshot = JSON.stringify(db, null, 2);
    s3WriteChain = s3WriteChain
      .then(() => s3Store.putBuffer('db.json', Buffer.from(snapshot, 'utf8'), 'application/json'))
      .catch((err) => {
        console.error('[shelf] Failed to persist db.json to S3/R2:', err.message);
      });
    return s3WriteChain;
  }
  saveDbLocal();
  return Promise.resolve();
}

function logActivity(type, message) {
  db.activity.unshift({
    id: crypto.randomUUID(),
    type,
    message: String(message || '').slice(0, 240),
    at: new Date().toISOString(),
  });
  if (db.activity.length > MAX_ACTIVITY_ENTRIES) {
    db.activity.length = MAX_ACTIVITY_ENTRIES;
  }
}

function recordLoginIp(req, { source = 'login', note = '' } = {}) {
  const ip = getClientIp(req);
  const entry = {
    id: crypto.randomUUID(),
    ip,
    at: new Date().toISOString(),
    source: ['login', 'setup', 'manual'].includes(source) ? source : 'login',
    note: String(note || '').trim().slice(0, 120),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
  };
  if (!Array.isArray(db.loginIps)) db.loginIps = [];
  db.loginIps.unshift(entry);
  if (db.loginIps.length > MAX_LOGIN_IP_ENTRIES) {
    db.loginIps.length = MAX_LOGIN_IP_ENTRIES;
  }
  return entry;
}

function getDeviceLabel(ip) {
  const dev = (db.ipDevices || []).find((d) => d.ip === ip);
  return dev && dev.name ? `${dev.name} (${ip})` : ip;
}

function upsertIpDevice(req, { ipOverride = null, incrementLogin = false, name = undefined, note = undefined } = {}) {
  const ip = ipOverride || getClientIp(req);
  const now = new Date().toISOString();
  const ua = req ? String(req.headers['user-agent'] || '').slice(0, 200) : '';
  if (!Array.isArray(db.ipDevices)) db.ipDevices = [];
  let dev = db.ipDevices.find((d) => d.ip === ip);
  if (!dev) {
    dev = {
      ip,
      name: '',
      note: '',
      firstSeenAt: now,
      lastSeenAt: now,
      loginCount: 0,
      lastUserAgent: ua,
      snapshots: [],
    };
    db.ipDevices.unshift(dev);
  }
  dev.lastSeenAt = now;
  if (ua) dev.lastUserAgent = ua;
  if (incrementLogin) dev.loginCount = (dev.loginCount || 0) + 1;
  if (name !== undefined) dev.name = String(name || '').trim().slice(0, 64);
  if (note !== undefined) dev.note = String(note || '').trim().slice(0, 160);
  db.ipDevices.sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt));
  if (db.ipDevices.length > MAX_IP_DEVICES) {
    db.ipDevices.length = MAX_IP_DEVICES;
  }
  return dev;
}

function collectServerDiagnostics(req) {
  return {
    ip: getClientIp(req),
    protocol: isSecureRequest(req) ? 'https' : 'http',
    httpVersion: req.httpVersion || '1.1',
    host: String(req.headers['x-forwarded-host'] || req.headers.host || '').slice(0, 120),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 240),
    acceptLanguage: String(req.headers['accept-language'] || '').slice(0, 120),
    secChUa: String(req.headers['sec-ch-ua'] || '').slice(0, 160),
    secChUaPlatform: String(req.headers['sec-ch-ua-platform'] || '').slice(0, 64),
    secChUaPlatformVersion: String(req.headers['sec-ch-ua-platform-version'] || '').slice(0, 64),
    secChUaMobile: String(req.headers['sec-ch-ua-mobile'] || '').slice(0, 16),
    secChUaArch: String(req.headers['sec-ch-ua-arch'] || '').slice(0, 48),
    secChUaModel: String(req.headers['sec-ch-ua-model'] || '').slice(0, 80),
    dnt: String(req.headers['dnt'] || ''),
    gpc: String(req.headers['sec-gpc'] || ''),
    cfCountry: String(req.headers['cf-ipcountry'] || '').slice(0, 16),
    observedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Authentication & Security Helpers
// ---------------------------------------------------------------------------
const loginFailures = new Map(); // ip -> { count, resetAt }
const heartHits = new Map(); // ip -> number[]

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hex] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyAdminPassword(password) {
  if (db.auth.passwordHash) {
    return verifyPassword(password, db.auth.passwordHash);
  }
  if (ENV_ADMIN_PASSWORD) {
    const a = crypto.createHash('sha256').update(String(password)).digest();
    const b = crypto.createHash('sha256').update(ENV_ADMIN_PASSWORD).digest();
    return crypto.timingSafeEqual(a, b);
  }
  return false;
}

function hasAdminPassword() {
  return Boolean(db.auth.passwordHash || ENV_ADMIN_PASSWORD);
}

function hashSessionToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        map[key] = decodeURIComponent(val);
      } catch {
        map[key] = val;
      }
    }
  }
  return map;
}

function pruneExpiredSessions() {
  const now = Date.now();
  db.auth.sessions = (db.auth.sessions || []).filter((s) => s && s.expiresAt > now);
}

function normalizeIp(raw) {
  if (!raw || typeof raw !== 'string') return 'unknown';
  let ip = raw.split(',')[0].trim();
  if (!ip) return 'unknown';
  if (ip.startsWith('[')) {
    const end = ip.indexOf(']');
    if (end > 1) ip = ip.slice(1, end);
  }
  if (ip.toLowerCase().startsWith('::ffff:')) {
    const v4 = ip.slice(7);
    if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?$/.test(v4)) ip = v4;
  }
  if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(ip)) {
    ip = ip.slice(0, ip.lastIndexOf(':'));
  }
  return ip.slice(0, 64) || 'unknown';
}

function getClientIp(req) {
  const candidates = [
    req.headers['cf-connecting-ip'],
    req.headers['true-client-ip'],
    req.headers['x-forwarded-for'],
    req.headers['x-real-ip'],
    req.socket?.remoteAddress,
  ];
  for (const candidate of candidates) {
    if (candidate && typeof candidate === 'string' && candidate.trim()) {
      return normalizeIp(candidate);
    }
  }
  return 'unknown';
}

function isLoopbackRequest(req) {
  const addr = req.socket?.remoteAddress || '';
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

function isSecureRequest(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  if (proto === 'https') return true;
  return Boolean(req.socket && req.socket.encrypted);
}

function buildSessionCookie(token, maxAgeSec, req) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  return parts.join('; ');
}

function getSession(req) {
  pruneExpiredSessions();
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE];
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  return db.auth.sessions.find((s) => s.tokenHash === tokenHash) || null;
}

function createSession(req) {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const session = {
    id: crypto.randomUUID(),
    tokenHash: hashSessionToken(token),
    createdAt: new Date(now).toISOString(),
    lastSeenAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_TTL_MS,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 140),
    ip: getClientIp(req),
  };
  db.auth.sessions.unshift(session);
  if (db.auth.sessions.length > 20) db.auth.sessions.length = 20;
  return { token, session };
}

function checkLoginRateLimit(ip) {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || entry.resetAt <= now) {
    return { blocked: false, retryAfterSec: 0 };
  }
  if (entry.count >= LOGIN_MAX_FAILS) {
    return { blocked: true, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { blocked: false, retryAfterSec: 0 };
}

function recordLoginFailure(ip) {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginFailures.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearLoginFailures(ip) {
  loginFailures.delete(ip);
}

function checkSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const originHost = new URL(origin).host;
    const requestHost = req.headers['x-forwarded-host'] || req.headers.host || '';
    return originHost === String(requestHost).split(',')[0].trim();
  } catch {
    return false;
  }
}

function checkHeartRate(ip) {
  const now = Date.now();
  const hits = (heartHits.get(ip) || []).filter((ts) => now - ts < 60_000);
  if (hits.length >= 40) return false;
  hits.push(now);
  heartHits.set(ip, hits);
  return true;
}

// ---------------------------------------------------------------------------
// General Helpers
// ---------------------------------------------------------------------------
function isInsideDir(baseDir, targetPath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget === resolvedBase || resolvedTarget.startsWith(resolvedBase + path.sep);
}

function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // ignore cleanup errors
  }
}

function sanitizeFilename(input, fallback = 'application.bin') {
  const base = path.basename(String(input || '').replace(/\\/g, '/')).trim();
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_')
    .replace(/^\.+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  if (cleaned.length > 180) {
    const ext = path.extname(cleaned).slice(0, 20);
    return cleaned.slice(0, 180 - ext.length) + ext;
  }
  return cleaned;
}

function contentDispositionAttachment(filename) {
  const asciiFallback = filename.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(filename).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

function normalizePlatform(input) {
  const value = String(input || '').trim().toLowerCase();
  return VALID_PLATFORMS.has(value) ? value : 'other';
}

function normalizeTags(input) {
  if (Array.isArray(input)) {
    return [...new Set(input.map((t) => String(t || '').trim()).filter(Boolean))].slice(0, 12).map((t) => t.slice(0, 32));
  }
  if (typeof input === 'string') {
    return [...new Set(input.split(',').map((t) => t.trim()).filter(Boolean))].slice(0, 12).map((t) => t.slice(0, 32));
  }
  return [];
}

function detectPlatformFromFilename(filename) {
  const lower = String(filename || '').toLowerCase();
  if (lower.endsWith('.apk') || lower.endsWith('.aab')) return 'android';
  if (lower.endsWith('.exe') || lower.endsWith('.msi') || lower.endsWith('.msix')) return 'windows';
  if (lower.endsWith('.dmg') || lower.endsWith('.pkg')) return 'macos';
  if (
    lower.endsWith('.appimage') ||
    lower.endsWith('.deb') ||
    lower.endsWith('.rpm') ||
    lower.endsWith('.snap') ||
    lower.endsWith('.flatpak')
  ) {
    return 'linux';
  }
  if (lower.endsWith('.ipa')) return 'ios';
  if (lower.endsWith('.zip') || lower.endsWith('.tar.gz') || lower.endsWith('.tgz') || lower.endsWith('.7z') || lower.endsWith('.rar')) {
    return 'web';
  }
  return 'other';
}

function getHeaderParam(req, headerName, queryParams, queryKey) {
  const fromQuery = queryParams.get(queryKey);
  if (fromQuery !== null && fromQuery !== undefined) return String(fromQuery);
  const rawHeader = req.headers[headerName.toLowerCase()];
  if (rawHeader === undefined) return '';
  try {
    return decodeURIComponent(String(rawHeader));
  } catch {
    return String(rawHeader);
  }
}

function baseSecurityHeaders() {
  return {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'DENY',
  };
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    ...baseSecurityHeaders(),
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function sendError(res, statusCode, message, extraHeaders = {}) {
  sendJson(res, statusCode, { error: message }, extraHeaders);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        req.destroy();
        reject(Object.assign(new Error('Request body is too large'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function streamRequestToFile(req, destPath, maxBytes) {
  return new Promise((resolve, reject) => {
    const tmpPath = `${destPath}.${process.pid}.${crypto.randomUUID()}.tmp`;
    const hash = crypto.createHash('sha256');
    const out = fs.createWriteStream(tmpPath);
    let totalBytes = 0;
    let settled = false;

    const cleanup = (err) => {
      if (settled) return;
      settled = true;
      out.destroy();
      safeUnlink(tmpPath);
      reject(err);
    };

    req.on('aborted', () => {
      cleanup(Object.assign(new Error('Upload was aborted'), { statusCode: 499 }));
    });
    req.on('close', () => {
      if (!req.complete && !settled) {
        cleanup(Object.assign(new Error('Upload connection closed before completion'), { statusCode: 499 }));
      }
    });
    req.on('error', cleanup);
    out.on('error', cleanup);

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        req.destroy();
        cleanup(Object.assign(new Error('File exceeds maximum allowed size'), { statusCode: 413 }));
        return;
      }
      hash.update(chunk);
    });

    out.on('finish', () => {
      if (settled) return;
      if (totalBytes === 0) {
        settled = true;
        safeUnlink(tmpPath);
        reject(Object.assign(new Error('Uploaded file is empty'), { statusCode: 400 }));
        return;
      }
      try {
        fs.renameSync(tmpPath, destPath);
        settled = true;
        resolve({ size: totalBytes, sha256: hash.digest('hex') });
      } catch (err) {
        cleanup(err);
      }
    });

    req.pipe(out);
  });
}

function isValidImageSignature(filePath, ext) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buf, 0, 16, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;
    if (ext === '.png') return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (ext === '.jpg' || ext === '.jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    if (ext === '.gif') return buf.subarray(0, 4).toString('ascii') === 'GIF8';
    if (ext === '.webp') return bytesRead >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
    if (ext === '.ico') return buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00;
    return false;
  } catch {
    return false;
  }
}

function getLatestVersion(app) {
  if (!app.versions || app.versions.length === 0) return null;
  if (app.latestVersionId) {
    const explicit = app.versions.find((v) => v.id === app.latestVersionId);
    if (explicit) return explicit;
  }
  return app.versions[0];
}

function serializeApp(app, { scope = 'public' } = {}) {
  const apiBase = scope === 'admin' ? '/api/admin/apps' : '/api/public/apps';
  const versions = (app.versions || []).map((v) => ({
    id: v.id,
    version: v.version,
    originalName: v.originalName,
    size: v.size,
    sha256: v.sha256,
    changelog: v.changelog || '',
    downloadCount: v.downloadCount || 0,
    uploadedAt: v.uploadedAt,
    downloadUrl: `${apiBase}/${encodeURIComponent(app.id)}/versions/${encodeURIComponent(v.id)}/download`,
  }));
  const latest = getLatestVersion(app);
  const totalDownloads = versions.reduce((sum, v) => sum + v.downloadCount, 0);
  const totalSize = versions.reduce((sum, v) => sum + (v.size || 0), 0);
  const base = {
    id: app.id,
    name: app.name,
    description: app.description || '',
    platform: app.platform || 'other',
    tags: app.tags || [],
    likes: app.likes || 0,
    hasIcon: Boolean(app.iconFile),
    iconUrl: app.iconFile
      ? `${apiBase}/${encodeURIComponent(app.id)}/icon?v=${encodeURIComponent(app.iconUpdatedAt || '1')}`
      : null,
    latestVersionId: latest ? latest.id : null,
    latestVersion: latest ? versions.find((v) => v.id === latest.id) || versions[0] : null,
    latestDownloadUrl: latest ? `${apiBase}/${encodeURIComponent(app.id)}/download` : null,
    versionCount: versions.length,
    totalDownloads,
    totalSize,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
    versions,
  };
  if (scope === 'admin') {
    base.published = app.published !== false;
  }
  return base;
}

function filterAndSortApps(apps, searchParams) {
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const platform = (searchParams.get('platform') || 'all').trim().toLowerCase();
  const sort = (searchParams.get('sort') || 'updated').trim().toLowerCase();
  let items = apps;
  if (platform && platform !== 'all') {
    items = items.filter((a) => a.platform === platform);
  }
  if (q) {
    items = items.filter((a) => {
      const inMeta =
        a.name.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.platform.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q));
      const inVersions = a.versions.some(
        (v) =>
          v.version.toLowerCase().includes(q) ||
          v.originalName.toLowerCase().includes(q) ||
          v.changelog.toLowerCase().includes(q)
      );
      return inMeta || inVersions;
    });
  }
  switch (sort) {
    case 'name':
      items.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      break;
    case 'downloads':
      items.sort((a, b) => b.totalDownloads - a.totalDownloads || b.updatedAt.localeCompare(a.updatedAt));
      break;
    case 'likes':
      items.sort((a, b) => b.likes - a.likes || b.updatedAt.localeCompare(a.updatedAt));
      break;
    case 'size':
      items.sort((a, b) => b.totalSize - a.totalSize || b.updatedAt.localeCompare(a.updatedAt));
      break;
    case 'updated':
    default:
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      break;
  }
  return items;
}

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push(net.address);
      }
    }
  }
  return addresses;
}

function parseRangeHeader(rangeHeader, fileSize) {
  if (!rangeHeader || !rangeHeader.startsWith('bytes=')) return null;
  const spec = rangeHeader.replace(/^bytes=/, '').split(',')[0].trim();
  const match = /^(\d*)-(\d*)$/.exec(spec);
  if (!match) return null;
  const [, startStr, endStr] = match;
  if (startStr === '' && endStr === '') return null;
  let start;
  let end;
  if (startStr === '') {
    const suffixLength = Number.parseInt(endStr, 10);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return null;
    start = Math.max(fileSize - suffixLength, 0);
    end = fileSize - 1;
  } else {
    start = Number.parseInt(startStr, 10);
    end = endStr === '' ? fileSize - 1 : Number.parseInt(endStr, 10);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= fileSize || end < start) {
    return { invalid: true };
  }
  return { start, end: Math.min(end, fileSize - 1) };
}

async function deleteStoredFile(kind, name) {
  if (!name) return;
  if (s3Store) {
    await s3Store.deleteObject(`${kind}/${name}`).catch(() => {});
    return;
  }
  const baseDir = kind === 'icons' ? ICONS_DIR : FILES_DIR;
  const fullPath = path.join(baseDir, name);
  if (isInsideDir(baseDir, fullPath)) safeUnlink(fullPath);
}

async function serveStoredIcon(res, app) {
  if (!app.iconFile) {
    sendError(res, 404, 'No custom icon set');
    return;
  }
  const ext = path.extname(app.iconFile).toLowerCase();
  const mime = ICON_EXT_MIME[ext] || 'application/octet-stream';

  if (s3Store) {
    const upstream = await s3Store.getStream(`icons/${app.iconFile}`);
    if (upstream.statusCode === 404) {
      upstream.resume();
      sendError(res, 404, 'Icon not found');
      return;
    }
    res.writeHead(200, {
      ...baseSecurityHeaders(),
      'Content-Type': mime,
      ...(upstream.headers['content-length'] ? { 'Content-Length': upstream.headers['content-length'] } : {}),
      'Cache-Control': 'public, max-age=86400',
    });
    upstream.pipe(res);
    return;
  }

  const iconPath = path.join(ICONS_DIR, app.iconFile);
  if (!isInsideDir(ICONS_DIR, iconPath) || !fs.existsSync(iconPath)) {
    sendError(res, 404, 'Icon file not found');
    return;
  }
  const stat = fs.statSync(iconPath);
  res.writeHead(200, {
    ...baseSecurityHeaders(),
    'Content-Type': mime,
    'Content-Length': stat.size,
    'Cache-Control': 'public, max-age=86400',
  });
  fs.createReadStream(iconPath).pipe(res);
}

async function serveVersionDownload(req, res, app, version, { countDownload = true } = {}) {
  const ext = path.extname(version.originalName).toLowerCase();
  const contentType = DOWNLOAD_MIME[ext] || 'application/octet-stream';
  const rangeHeader = req.headers.range || null;

  const baseHeaders = {
    ...baseSecurityHeaders(),
    'Content-Type': contentType,
    'Content-Disposition': contentDispositionAttachment(version.originalName),
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
    'ETag': `"${version.sha256 || version.id}"`,
  };

  if (s3Store) {
    if (req.method === 'HEAD') {
      const head = await s3Store.headObject(`files/${version.storedName}`);
      if (head.statusCode === 404) {
        sendError(res, 404, 'Stored file not found');
        return;
      }
      res.writeHead(200, {
        ...baseHeaders,
        ...(head.headers['content-length'] ? { 'Content-Length': head.headers['content-length'] } : {}),
      });
      res.end();
      return;
    }

    const upstream = await s3Store.getStream(`files/${version.storedName}`, rangeHeader);
    if (upstream.statusCode === 404) {
      upstream.resume();
      sendError(res, 404, 'Stored file not found');
      return;
    }
    const isStart = !rangeHeader || /^bytes=0-/.test(rangeHeader);
    if (countDownload && isStart && upstream.statusCode < 300) {
      version.downloadCount = (version.downloadCount || 0) + 1;
      logActivity('download', `Downloaded ${app.name} v${version.version}`);
      await saveDb();
    }
    const headers = { ...baseHeaders };
    if (upstream.headers['content-length']) headers['Content-Length'] = upstream.headers['content-length'];
    if (upstream.headers['content-range']) headers['Content-Range'] = upstream.headers['content-range'];
    res.writeHead(upstream.statusCode, headers);
    upstream.pipe(res);
    return;
  }

  const storedPath = path.join(FILES_DIR, version.storedName);
  if (!isInsideDir(FILES_DIR, storedPath) || !fs.existsSync(storedPath)) {
    sendError(res, 404, 'Stored file could not be found on disk');
    return;
  }
  const stat = fs.statSync(storedPath);
  const range = parseRangeHeader(rangeHeader, stat.size);
  if (range && range.invalid) {
    res.writeHead(416, { ...baseSecurityHeaders(), 'Content-Range': `bytes */${stat.size}`, 'Accept-Ranges': 'bytes' });
    res.end();
    return;
  }

  if (countDownload && req.method === 'GET' && (!range || range.start === 0)) {
    version.downloadCount = (version.downloadCount || 0) + 1;
    logActivity('download', `Downloaded ${app.name} v${version.version}`);
    try {
      await saveDb();
    } catch (err) {
      console.error('[shelf] Failed to persist download count:', err.message);
    }
  }

  if (range) {
    const chunkSize = range.end - range.start + 1;
    res.writeHead(206, {
      ...baseHeaders,
      'Content-Range': `bytes ${range.start}-${range.end}/${stat.size}`,
      'Content-Length': chunkSize,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(storedPath, { start: range.start, end: range.end }).pipe(res);
  } else {
    res.writeHead(200, {
      ...baseHeaders,
      'Content-Length': stat.size,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(storedPath).pipe(res);
  }
}

function serveStaticFile(req, res, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendError(res, 400, 'Invalid path');
    return;
  }

  let relativePath;
  if (decodedPath === '/admin' || decodedPath === '/admin/') {
    relativePath = 'admin.html';
  } else if (decodedPath === '/') {
    relativePath = 'index.html';
  } else {
    relativePath = decodedPath.replace(/^\/+/, '');
  }

  const targetPath = path.join(PUBLIC_DIR, relativePath);
  if (!isInsideDir(PUBLIC_DIR, targetPath)) {
    sendError(res, 403, 'Forbidden');
    return;
  }

  if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
    if (!path.extname(relativePath)) {
      const fallbackFile = relativePath.startsWith('admin') ? 'admin.html' : 'index.html';
      const fallbackPath = path.join(PUBLIC_DIR, fallbackFile);
      if (fs.existsSync(fallbackPath)) {
        const html = fs.readFileSync(fallbackPath);
        res.writeHead(200, {
          ...baseSecurityHeaders(),
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': html.length,
          'Cache-Control': 'no-cache',
        });
        res.end(html);
        return;
      }
    }
    sendError(res, 404, 'Not found');
    return;
  }

  const ext = path.extname(targetPath).toLowerCase();
  const baseName = path.basename(targetPath).toLowerCase();
  const noCacheStatic = ext === '.html' || ext === '.webmanifest' || baseName === 'sw.js';
  const stat = fs.statSync(targetPath);
  const extraStaticHeaders =
    baseName === 'admin.html'
      ? {
          'Accept-CH':
            'Sec-CH-UA, Sec-CH-UA-Mobile, Sec-CH-UA-Platform, Sec-CH-UA-Platform-Version, Sec-CH-UA-Arch, Sec-CH-UA-Model',
        }
      : {};
  res.writeHead(200, {
    ...baseSecurityHeaders(),
    ...extraStaticHeaders,
    'Content-Type': STATIC_MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': noCacheStatic ? 'no-cache' : 'public, max-age=300',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(targetPath).pipe(res);
}

// ---------------------------------------------------------------------------
// Public API Handler
// ---------------------------------------------------------------------------
async function handlePublicApi(req, res, url) {
  const { pathname, searchParams } = url;
  const method = req.method || 'GET';

  if (pathname === '/api/public/info' && method === 'GET') {
    const publishedApps = db.apps.filter((a) => a.published !== false).map((a) => serializeApp(a, { scope: 'public' }));
    sendJson(res, 200, {
      settings: {
        siteTitle: db.settings.siteTitle || DEFAULT_SETTINGS.siteTitle,
        siteSubtitle: db.settings.siteSubtitle || DEFAULT_SETTINGS.siteSubtitle,
        ownerLabel: db.settings.ownerLabel || DEFAULT_SETTINGS.ownerLabel,
        showDownloads: db.settings.showDownloads !== false,
        showHearts: db.settings.showHearts !== false,
      },
      stats: {
        totalApps: publishedApps.length,
        totalVersions: publishedApps.reduce((s, a) => s + a.versionCount, 0),
        totalDownloads: publishedApps.reduce((s, a) => s + a.totalDownloads, 0),
      },
    });
    return;
  }

  if (pathname === '/api/public/apps' && method === 'GET') {
    const published = db.apps.filter((a) => a.published !== false).map((a) => serializeApp(a, { scope: 'public' }));
    sendJson(res, 200, { apps: filterAndSortApps(published, searchParams) });
    return;
  }

  const appMatch = /^\/api\/public\/apps\/([^/]+)(\/.*)?$/.exec(pathname);
  if (!appMatch) {
    sendError(res, 404, 'Not found');
    return;
  }
  let appId;
  try {
    appId = decodeURIComponent(appMatch[1]);
  } catch {
    sendError(res, 400, 'Invalid ID');
    return;
  }
  const rest = appMatch[2] || '';
  const app = db.apps.find((a) => a.id === appId && a.published !== false);
  if (!app) {
    sendError(res, 404, 'Application not found');
    return;
  }

  if (rest === '' && method === 'GET') {
    sendJson(res, 200, { app: serializeApp(app, { scope: 'public' }) });
    return;
  }

  if (rest === '/icon' && method === 'GET') {
    await serveStoredIcon(res, app);
    return;
  }

  if (rest === '/heart' && method === 'POST') {
    if (!checkHeartRate(getClientIp(req))) {
      sendError(res, 429, 'Too many requests');
      return;
    }
    const body = await readJsonBody(req);
    const liked = Boolean(body.liked);
    app.likes = Math.max(0, (app.likes || 0) + (liked ? 1 : -1));
    logActivity('heart', `${liked ? 'Favorited' : 'Removed favorite on'} "${app.name}"`);
    await saveDb();
    sendJson(res, 200, { likes: app.likes });
    return;
  }

  if (rest === '/download' && (method === 'GET' || method === 'HEAD')) {
    const latest = getLatestVersion(app);
    if (!latest) {
      sendError(res, 404, 'No downloadable file available yet');
      return;
    }
    await serveVersionDownload(req, res, app, latest, { countDownload: true });
    return;
  }

  const verMatch = /^\/versions\/([^/]+)\/download$/.exec(rest);
  if (verMatch && (method === 'GET' || method === 'HEAD')) {
    const versionId = decodeURIComponent(verMatch[1]);
    const version = (app.versions || []).find((v) => v.id === versionId);
    if (!version) {
      sendError(res, 404, 'Version not found');
      return;
    }
    await serveVersionDownload(req, res, app, version, { countDownload: true });
    return;
  }

  sendError(res, 404, 'Not found');
}

// ---------------------------------------------------------------------------
// Admin API Handler (Strictly Authenticated)
// ---------------------------------------------------------------------------
async function handleAdminApi(req, res, url) {
  const { pathname, searchParams } = url;
  const method = req.method || 'GET';
  const ip = getClientIp(req);

  // CSRF origin guard for all mutating admin routes
  if (method !== 'GET' && method !== 'HEAD' && !checkSameOrigin(req)) {
    sendError(res, 403, 'Cross-origin request blocked');
    return;
  }

  // Status endpoint (safe to query unauthenticated to decide login vs setup screen)
  if (pathname === '/api/admin/status' && method === 'GET') {
    const session = getSession(req);
    const configured = hasAdminPassword();
    const setupAllowed = !configured && !IS_PROD && isLoopbackRequest(req);
    sendJson(res, 200, {
      authenticated: Boolean(session),
      setupRequired: !configured,
      setupAllowed,
      passwordFromEnv: Boolean(!db.auth.passwordHash && ENV_ADMIN_PASSWORD),
      storageType: s3Store ? 's3' : 'local',
      siteTitle: db.settings.siteTitle || DEFAULT_SETTINGS.siteTitle,
    });
    return;
  }

  // Local-only initial setup (disabled in production or once a password is configured)
  if (pathname === '/api/admin/setup' && method === 'POST') {
    if (hasAdminPassword()) {
      sendError(res, 409, 'Admin password is already configured');
      return;
    }
    if (IS_PROD || !isLoopbackRequest(req)) {
      sendError(res, 403, 'Initial setup must be done via ADMIN_PASSWORD environment variable in production or from localhost.');
      return;
    }
    const body = await readJsonBody(req);
    const password = String(body.password || '');
    if (password.length < 8) {
      sendError(res, 400, 'Choose a password with at least 8 characters');
      return;
    }
    db.auth.passwordHash = hashPassword(password);
    const { token } = createSession(req);
    if (db.settings.recordLoginIps !== false) {
      recordLoginIp(req, { source: 'setup' });
      upsertIpDevice(req, { incrementLogin: true });
    }
    logActivity('auth', `Admin password configured and console unlocked from ${getDeviceLabel(ip)}`);
    await saveDb();
    sendJson(
      res,
      201,
      { authenticated: true },
      { 'Set-Cookie': buildSessionCookie(token, Math.floor(SESSION_TTL_MS / 1000), req) }
    );
    return;
  }

  // Login
  if (pathname === '/api/admin/login' && method === 'POST') {
    const limit = checkLoginRateLimit(ip);
    if (limit.blocked) {
      sendError(res, 429, `Too many failed attempts. Try again in ${limit.retryAfterSec}s.`, {
        'Retry-After': String(limit.retryAfterSec),
      });
      return;
    }
    if (!hasAdminPassword()) {
      sendError(res, 503, 'Admin password is not configured. Set the ADMIN_PASSWORD environment variable.');
      return;
    }
    const body = await readJsonBody(req);
    const password = String(body.password || '');
    if (!verifyAdminPassword(password)) {
      recordLoginFailure(ip);
      sendError(res, 401, 'Incorrect password');
      return;
    }
    clearLoginFailures(ip);
    const { token } = createSession(req);
    if (db.settings.recordLoginIps !== false) {
      recordLoginIp(req, { source: 'login' });
      upsertIpDevice(req, { incrementLogin: true });
    }
    logActivity('auth', `Signed in from ${getDeviceLabel(ip)}`);
    await saveDb();
    sendJson(
      res,
      200,
      { authenticated: true },
      { 'Set-Cookie': buildSessionCookie(token, Math.floor(SESSION_TTL_MS / 1000), req) }
    );
    return;
  }

  // Logout
  if (pathname === '/api/admin/logout' && method === 'POST') {
    const cookies = parseCookies(req);
    const rawToken = cookies[SESSION_COOKIE];
    if (rawToken) {
      const tokenHash = hashSessionToken(rawToken);
      const existed = (db.auth.sessions || []).some((s) => s.tokenHash === tokenHash);
      db.auth.sessions = (db.auth.sessions || []).filter((s) => s.tokenHash !== tokenHash);
      if (existed) logActivity('auth', `Signed out from ${getDeviceLabel(ip)}`);
      await saveDb();
    }
    sendJson(res, 200, { authenticated: false }, { 'Set-Cookie': buildSessionCookie('', 0, req) });
    return;
  }

  // --- Everything below requires a valid session ---
  const session = getSession(req);
  if (!session) {
    sendError(res, 401, 'Authentication required');
    return;
  }
  session.lastSeenAt = new Date().toISOString();

  // Overview / Server Status
  if (pathname === '/api/admin/overview' && method === 'GET') {
    const apps = db.apps.map((a) => serializeApp(a, { scope: 'admin' }));
    const mem = process.memoryUsage();
    sendJson(res, 200, {
      settings: db.settings,
      stats: {
        totalApps: apps.length,
        publishedApps: apps.filter((a) => a.published).length,
        draftApps: apps.filter((a) => !a.published).length,
        totalVersions: apps.reduce((s, a) => s + a.versionCount, 0),
        totalSize: apps.reduce((s, a) => s + a.totalSize, 0),
        totalDownloads: apps.reduce((s, a) => s + a.totalDownloads, 0),
        totalLikes: apps.reduce((s, a) => s + a.likes, 0),
      },
      server: {
        uptimeSec: Math.floor(process.uptime()),
        nodeVersion: process.version,
        rssBytes: mem.rss,
        storageType: s3Store ? 's3' : 'local',
        storageTarget: s3Store ? `${s3Store.bucket} (${new URL(s3Store.endpoint).host})` : DATA_DIR,
        lanMode: LAN_MODE,
        lanUrls: LAN_MODE ? getLanAddresses().map((addr) => `http://${addr}:${PORT}`) : [],
        maxFileBytes: MAX_APP_FILE_BYTES,
      },
      sessions: (db.auth.sessions || []).map((s) => ({
        id: s.id,
        current: s.id === session.id,
        createdAt: s.createdAt,
        lastSeenAt: s.lastSeenAt,
        ip: s.ip,
        userAgent: s.userAgent,
      })),
      currentIp: ip,
      loginIps: db.loginIps || [],
      ipDevices: db.ipDevices || [],
      serverDiagnostics: collectServerDiagnostics(req),
      activity: db.activity.slice(0, 100),
    });
    return;
  }

  // Update Site Settings
  if (pathname === '/api/admin/settings' && method === 'PATCH') {
    const body = await readJsonBody(req);
    if (body.siteTitle !== undefined) {
      db.settings.siteTitle = String(body.siteTitle || '').trim().slice(0, 48) || DEFAULT_SETTINGS.siteTitle;
    }
    if (body.siteSubtitle !== undefined) {
      db.settings.siteSubtitle = String(body.siteSubtitle || '').trim().slice(0, 140);
    }
    if (body.ownerLabel !== undefined) {
      db.settings.ownerLabel = String(body.ownerLabel || '').trim().slice(0, 48);
    }
    if (body.showDownloads !== undefined) db.settings.showDownloads = Boolean(body.showDownloads);
    if (body.showHearts !== undefined) db.settings.showHearts = Boolean(body.showHearts);
    if (body.recordLoginIps !== undefined) db.settings.recordLoginIps = Boolean(body.recordLoginIps);
    logActivity('settings', 'Updated console settings');
    await saveDb();
    sendJson(res, 200, { settings: db.settings });
    return;
  }

  // Export database backup (sessions stripped)
  if (pathname === '/api/admin/backup' && method === 'GET') {
    const backup = {
      exportedAt: new Date().toISOString(),
      schemaVersion: db.schemaVersion,
      settings: db.settings,
      ipDevices: db.ipDevices || [],
      loginIps: db.loginIps || [],
      apps: db.apps,
    };
    const buf = Buffer.from(JSON.stringify(backup, null, 2), 'utf8');
    const stamp = new Date().toISOString().slice(0, 10);
    res.writeHead(200, {
      ...baseSecurityHeaders(),
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="shelf-backup-${stamp}.json"`,
      'Content-Length': buf.length,
      'Cache-Control': 'no-store',
    });
    res.end(buf);
    return;
  }

  // Change password
  if (pathname === '/api/admin/password' && method === 'POST') {
    const body = await readJsonBody(req);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (!verifyAdminPassword(currentPassword)) {
      sendError(res, 401, 'Current password is incorrect');
      return;
    }
    if (newPassword.length < 8) {
      sendError(res, 400, 'New password must be at least 8 characters');
      return;
    }
    db.auth.passwordHash = hashPassword(newPassword);
    db.auth.sessions = [session];
    logActivity('auth', 'Changed admin password and revoked other sessions');
    await saveDb();
    sendJson(res, 200, { updated: true });
    return;
  }

  // Revoke other sessions
  if (pathname === '/api/admin/sessions/revoke' && method === 'POST') {
    const before = db.auth.sessions.length;
    db.auth.sessions = db.auth.sessions.filter((s) => s.id === session.id);
    logActivity('auth', `Signed out ${Math.max(0, before - db.auth.sessions.length)} other session(s)`);
    await saveDb();
    sendJson(res, 200, { activeSessions: db.auth.sessions.length });
    return;
  }

  // Stored Login IPs
  if (pathname === '/api/admin/login-ips' && method === 'GET') {
    sendJson(res, 200, {
      currentIp: ip,
      recordLoginIps: db.settings.recordLoginIps !== false,
      entries: db.loginIps || [],
    });
    return;
  }

  if (pathname === '/api/admin/login-ips/export' && method === 'GET') {
    const payload = {
      exportedAt: new Date().toISOString(),
      currentIp: ip,
      totalDevices: (db.ipDevices || []).length,
      totalEntries: (db.loginIps || []).length,
      devices: db.ipDevices || [],
      entries: db.loginIps || [],
    };
    const buf = Buffer.from(JSON.stringify(payload, null, 2), 'utf8');
    const stamp = new Date().toISOString().slice(0, 10);
    res.writeHead(200, {
      ...baseSecurityHeaders(),
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="shelf-login-ips-${stamp}.json"`,
      'Content-Length': buf.length,
      'Cache-Control': 'no-store',
    });
    res.end(buf);
    return;
  }

  if (pathname === '/api/admin/login-ips' && method === 'POST') {
    const body = await readJsonBody(req);
    const entry = recordLoginIp(req, { source: 'manual', note: body.note });
    upsertIpDevice(req, { incrementLogin: true });
    logActivity('auth', `Stored IP ${getDeviceLabel(entry.ip)}${entry.note ? ` — ${entry.note}` : ''}`);
    await saveDb();
    sendJson(res, 201, { entry, currentIp: ip, entries: db.loginIps || [], ipDevices: db.ipDevices || [] });
    return;
  }

  if (pathname === '/api/admin/login-ips' && method === 'DELETE') {
    const removed = (db.loginIps || []).length;
    db.loginIps = [];
    logActivity('auth', `Cleared ${removed} stored login IP record(s)`);
    await saveDb();
    sendJson(res, 200, { cleared: true, removed });
    return;
  }

  const loginIpMatch = /^\/api\/admin\/login-ips\/([^/]+)$/.exec(pathname);
  if (loginIpMatch) {
    let entryId;
    try {
      entryId = decodeURIComponent(loginIpMatch[1]);
    } catch {
      sendError(res, 400, 'Invalid entry ID');
      return;
    }
    const idx = (db.loginIps || []).findIndex((entry) => entry.id === entryId);
    if (idx === -1) {
      sendError(res, 404, 'Login IP record not found');
      return;
    }
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      db.loginIps[idx].note = String(body.note || '').trim().slice(0, 120);
      await saveDb();
      sendJson(res, 200, { entry: db.loginIps[idx] });
      return;
    }
    if (method === 'DELETE') {
      db.loginIps.splice(idx, 1);
      await saveDb();
      sendJson(res, 200, { deleted: true, id: entryId });
      return;
    }
  }

  // On-demand Self-Diagnostics & Named Devices by IP (Admin-only)
  if (pathname === '/api/admin/diagnostics' && method === 'GET') {
    sendJson(res, 200, { server: collectServerDiagnostics(req) });
    return;
  }

  if (pathname === '/api/admin/devices' && method === 'GET') {
    sendJson(res, 200, { currentIp: ip, ipDevices: db.ipDevices || [] });
    return;
  }

  if (pathname === '/api/admin/devices/snapshot' && method === 'POST') {
    const body = await readJsonBody(req);
    const dev = upsertIpDevice(req, {
      name: body.deviceName !== undefined ? body.deviceName : undefined,
    });
    const snapshot = {
      id: crypto.randomUUID(),
      capturedAt: new Date().toISOString(),
      label: String(body.label || '').trim().slice(0, 80),
      server: collectServerDiagnostics(req),
      client: sanitizeClientDiagnostics(body.client),
    };
    if (!Array.isArray(dev.snapshots)) dev.snapshots = [];
    dev.snapshots.unshift(snapshot);
    if (dev.snapshots.length > MAX_DEVICE_SNAPSHOTS) {
      dev.snapshots.length = MAX_DEVICE_SNAPSHOTS;
    }
    logActivity(
      'device',
      `Saved diagnostics snapshot for ${getDeviceLabel(dev.ip)}${snapshot.label ? ` (${snapshot.label})` : ''}`
    );
    await saveDb();
    sendJson(res, 201, { device: dev, snapshot, ipDevices: db.ipDevices || [] });
    return;
  }

  const deviceSnapMatch = /^\/api\/admin\/devices\/([^/]+)\/snapshots\/([^/]+)$/.exec(pathname);
  if (deviceSnapMatch && method === 'DELETE') {
    let targetIp;
    let snapId;
    try {
      targetIp = decodeURIComponent(deviceSnapMatch[1]);
      snapId = decodeURIComponent(deviceSnapMatch[2]);
    } catch {
      sendError(res, 400, 'Invalid device or snapshot ID');
      return;
    }
    const dev = (db.ipDevices || []).find((d) => d.ip === targetIp);
    if (!dev || !Array.isArray(dev.snapshots)) {
      sendError(res, 404, 'Device not found');
      return;
    }
    const snapIdx = dev.snapshots.findIndex((s) => s.id === snapId);
    if (snapIdx === -1) {
      sendError(res, 404, 'Snapshot not found');
      return;
    }
    dev.snapshots.splice(snapIdx, 1);
    logActivity('device', `Removed diagnostics snapshot from ${getDeviceLabel(dev.ip)}`);
    await saveDb();
    sendJson(res, 200, { deleted: true, ipDevices: db.ipDevices || [] });
    return;
  }

  const deviceMatch = /^\/api\/admin\/devices\/([^/]+)$/.exec(pathname);
  if (deviceMatch) {
    let targetIp;
    try {
      targetIp = decodeURIComponent(deviceMatch[1]);
    } catch {
      sendError(res, 400, 'Invalid IP address');
      return;
    }
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      let dev = (db.ipDevices || []).find((d) => d.ip === targetIp);
      if (!dev) {
        if (targetIp !== ip) {
          sendError(res, 404, 'Device not found');
          return;
        }
        dev = upsertIpDevice(req, {
          ipOverride: targetIp,
          name: body.name,
          note: body.note,
        });
      } else {
        if (body.name !== undefined) dev.name = String(body.name || '').trim().slice(0, 64);
        if (body.note !== undefined) dev.note = String(body.note || '').trim().slice(0, 160);
      }
      logActivity('device', dev.name ? `Named ${dev.ip} as "${dev.name}"` : `Updated device details for ${dev.ip}`);
      await saveDb();
      sendJson(res, 200, { device: dev, ipDevices: db.ipDevices || [] });
      return;
    }
    if (method === 'DELETE') {
      const devIdx = (db.ipDevices || []).findIndex((d) => d.ip === targetIp);
      if (devIdx === -1) {
        sendError(res, 404, 'Device not found');
        return;
      }
      const removedLabel = getDeviceLabel(targetIp);
      db.ipDevices.splice(devIdx, 1);
      logActivity('device', `Removed device record ${removedLabel}`);
      await saveDb();
      sendJson(res, 200, { deleted: true, ipDevices: db.ipDevices || [] });
      return;
    }
  }

  // List all apps (including drafts)
  if (pathname === '/api/admin/apps' && method === 'GET') {
    const apps = db.apps.map((a) => serializeApp(a, { scope: 'admin' }));
    sendJson(res, 200, { apps: filterAndSortApps(apps, searchParams) });
    return;
  }

  // Create app
  if (pathname === '/api/admin/apps' && method === 'POST') {
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim().slice(0, 100);
    if (!name) {
      sendError(res, 400, 'Application name is required');
      return;
    }
    const now = new Date().toISOString();
    const app = {
      id: crypto.randomUUID(),
      name,
      description: String(body.description || '').trim().slice(0, 2000),
      platform: normalizePlatform(body.platform),
      tags: normalizeTags(body.tags),
      published: body.published !== false,
      likes: 0,
      iconFile: null,
      iconUpdatedAt: null,
      latestVersionId: null,
      createdAt: now,
      updatedAt: now,
      versions: [],
    };
    db.apps.unshift(app);
    logActivity('create', `Created app "${name}"`);
    await saveDb();
    sendJson(res, 201, { app: serializeApp(app, { scope: 'admin' }) });
    return;
  }

  // Match /api/admin/apps/:appId...
  const appMatch = /^\/api\/admin\/apps\/([^/]+)(\/.*)?$/.exec(pathname);
  if (!appMatch) {
    sendError(res, 404, 'Admin endpoint not found');
    return;
  }
  const appId = decodeURIComponent(appMatch[1]);
  const rest = appMatch[2] || '';
  const appIndex = db.apps.findIndex((a) => a.id === appId);
  if (appIndex === -1) {
    sendError(res, 404, 'Application not found');
    return;
  }
  const app = db.apps[appIndex];

  if (rest === '' && method === 'GET') {
    sendJson(res, 200, { app: serializeApp(app, { scope: 'admin' }) });
    return;
  }

  if (rest === '' && method === 'PATCH') {
    const body = await readJsonBody(req);
    if (body.name !== undefined) {
      const nextName = String(body.name || '').trim().slice(0, 100);
      if (!nextName) {
        sendError(res, 400, 'Application name cannot be empty');
        return;
      }
      app.name = nextName;
    }
    if (body.description !== undefined) app.description = String(body.description || '').trim().slice(0, 2000);
    if (body.platform !== undefined) app.platform = normalizePlatform(body.platform);
    if (body.tags !== undefined) app.tags = normalizeTags(body.tags);
    if (body.published !== undefined) {
      app.published = Boolean(body.published);
      logActivity('visibility', `${app.published ? 'Published' : 'Hid'} "${app.name}"`);
    } else if (
      body.name !== undefined ||
      body.description !== undefined ||
      body.platform !== undefined ||
      body.tags !== undefined ||
      body.latestVersionId !== undefined
    ) {
      logActivity('edit', `Updated "${app.name}"`);
    }
    if (body.latestVersionId !== undefined) {
      const exists = app.versions.some((v) => v.id === body.latestVersionId);
      if (!exists) {
        sendError(res, 404, 'Version not found');
        return;
      }
      app.latestVersionId = body.latestVersionId;
    }
    app.updatedAt = new Date().toISOString();
    await saveDb();
    sendJson(res, 200, { app: serializeApp(app, { scope: 'admin' }) });
    return;
  }

  if (rest === '' && method === 'DELETE') {
    for (const v of app.versions || []) {
      await deleteStoredFile('files', v.storedName);
    }
    if (app.iconFile) {
      await deleteStoredFile('icons', app.iconFile);
    }
    const removedName = app.name;
    db.apps.splice(appIndex, 1);
    logActivity('delete', `Deleted app "${removedName}"`);
    await saveDb();
    sendJson(res, 200, { deleted: true, id: appId });
    return;
  }

  if (rest === '/download' && (method === 'GET' || method === 'HEAD')) {
    const latest = getLatestVersion(app);
    if (!latest) {
      sendError(res, 404, 'No versions uploaded yet');
      return;
    }
    await serveVersionDownload(req, res, app, latest, { countDownload: false });
    return;
  }

  if (rest === '/icon') {
    if (method === 'GET') {
      await serveStoredIcon(res, app);
      return;
    }
    if (method === 'POST') {
      const rawName = getHeaderParam(req, 'x-filename', searchParams, 'filename');
      const ext = path.extname(sanitizeFilename(rawName, 'icon.png')).toLowerCase();
      if (!ICON_EXT_MIME[ext]) {
        sendError(res, 400, 'Icon must be a PNG, JPG, WEBP, GIF, or ICO image');
        return;
      }
      const newIconFile = `${app.id}-${Date.now()}${ext}`;
      const localPath = path.join(ICONS_DIR, newIconFile);
      await streamRequestToFile(req, localPath, MAX_ICON_BYTES);
      if (!isValidImageSignature(localPath, ext)) {
        safeUnlink(localPath);
        sendError(res, 400, 'Uploaded file is not a valid image');
        return;
      }
      if (s3Store) {
        try {
          const buf = fs.readFileSync(localPath);
          await s3Store.putBuffer(`icons/${newIconFile}`, buf, ICON_EXT_MIME[ext]);
        } finally {
          safeUnlink(localPath);
        }
      }
      if (app.iconFile) {
        await deleteStoredFile('icons', app.iconFile);
      }
      app.iconFile = newIconFile;
      app.iconUpdatedAt = String(Date.now());
      app.updatedAt = new Date().toISOString();
      logActivity('edit', `Updated icon for "${app.name}"`);
      await saveDb();
      sendJson(res, 200, { app: serializeApp(app, { scope: 'admin' }) });
      return;
    }
    if (method === 'DELETE') {
      if (app.iconFile) {
        await deleteStoredFile('icons', app.iconFile);
        app.iconFile = null;
        app.iconUpdatedAt = null;
        app.updatedAt = new Date().toISOString();
        await saveDb();
      }
      sendJson(res, 200, { app: serializeApp(app, { scope: 'admin' }) });
      return;
    }
  }

  // Upload version
  if (rest === '/versions' && method === 'POST') {
    const rawFilename = getHeaderParam(req, 'x-filename', searchParams, 'filename');
    const originalName = sanitizeFilename(rawFilename, 'application.bin');
    const versionLabel = (getHeaderParam(req, 'x-version', searchParams, 'version') || '1.0.0').trim().slice(0, 64) || '1.0.0';
    const changelog = getHeaderParam(req, 'x-changelog', searchParams, 'changelog').trim().slice(0, 4000);
    const setAsLatest = getHeaderParam(req, 'x-set-latest', searchParams, 'setLatest') !== 'false';

    const versionId = crypto.randomUUID();
    const storedName = `${versionId}-${originalName}`;
    const destPath = path.join(FILES_DIR, storedName);
    if (!isInsideDir(FILES_DIR, destPath)) {
      sendError(res, 400, 'Invalid filename');
      return;
    }

    const { size, sha256 } = await streamRequestToFile(req, destPath, MAX_APP_FILE_BYTES);

    if (s3Store) {
      const ext = path.extname(originalName).toLowerCase();
      try {
        await s3Store.putFileStream(
          `files/${storedName}`,
          fs.createReadStream(destPath),
          size,
          DOWNLOAD_MIME[ext] || 'application/octet-stream'
        );
      } finally {
        safeUnlink(destPath);
      }
    }

    const now = new Date().toISOString();
    app.versions.unshift({
      id: versionId,
      version: versionLabel,
      originalName,
      storedName,
      size,
      sha256,
      changelog,
      downloadCount: 0,
      uploadedAt: now,
    });
    if (setAsLatest || !app.latestVersionId) app.latestVersionId = versionId;
    if (!app.platform || app.platform === 'other') {
      const detected = detectPlatformFromFilename(originalName);
      if (detected !== 'other') app.platform = detected;
    }
    app.updatedAt = now;
    logActivity('upload', `Uploaded ${app.name} v${versionLabel} (${originalName})`);
    await saveDb();

    const serialized = serializeApp(app, { scope: 'admin' });
    sendJson(res, 201, {
      app: serialized,
      version: serialized.versions.find((v) => v.id === versionId),
    });
    return;
  }

  const verMatch = /^\/versions\/([^/]+)(\/download)?$/.exec(rest);
  if (verMatch) {
    const versionId = decodeURIComponent(verMatch[1]);
    const action = verMatch[2] || '';
    const verIndex = app.versions.findIndex((v) => v.id === versionId);
    if (verIndex === -1) {
      sendError(res, 404, 'Version not found');
      return;
    }
    const version = app.versions[verIndex];

    if (action === '/download' && (method === 'GET' || method === 'HEAD')) {
      await serveVersionDownload(req, res, app, version, { countDownload: false });
      return;
    }
    if (action === '' && method === 'DELETE') {
      await deleteStoredFile('files', version.storedName);
      const removedVer = version.version;
      app.versions.splice(verIndex, 1);
      if (app.latestVersionId === versionId) {
        app.latestVersionId = app.versions[0] ? app.versions[0].id : null;
      }
      app.updatedAt = new Date().toISOString();
      logActivity('delete', `Removed ${app.name} v${removedVer}`);
      await saveDb();
      sendJson(res, 200, { app: serializeApp(app, { scope: 'admin' }) });
      return;
    }
  }

  sendError(res, 404, 'Admin endpoint not found');
}

// ---------------------------------------------------------------------------
// HTTP Server
// ---------------------------------------------------------------------------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname === '/api/health' && req.method === 'GET') {
      sendJson(res, 200, { ok: true, storage: s3Store ? 's3' : 'local' });
    } else if (url.pathname.startsWith('/api/public/')) {
      await handlePublicApi(req, res, url);
    } else if (url.pathname.startsWith('/api/admin/')) {
      await handleAdminApi(req, res, url);
    } else if (req.method === 'GET' || req.method === 'HEAD') {
      serveStaticFile(req, res, url.pathname);
    } else {
      sendError(res, 405, 'Method not allowed');
    }
  } catch (err) {
    const status = Number.isInteger(err.statusCode) ? err.statusCode : 500;
    if (status >= 500) console.error('[shelf] Request error:', err);
    if (!res.headersSent) {
      sendError(res, status, err.message || 'Internal server error');
    } else {
      res.destroy();
    }
  }
});

server.requestTimeout = 0;
server.headersTimeout = 60_000;

async function start() {
  await initDb();
  server.listen(PORT, HOST, () => {
    console.log('');
    console.log('  Shelf is running');
    console.log(`  Public view:   http://localhost:${PORT}/`);
    console.log(`  Admin console: http://localhost:${PORT}/admin`);
    console.log(`  Storage:       ${s3Store ? `S3/R2 (${s3Store.bucket})` : DATA_DIR}`);
    if (!hasAdminPassword()) {
      if (IS_PROD) {
        console.log('  [WARNING] ADMIN_PASSWORD is not set — /admin login is disabled until you set it.');
      } else {
        console.log('  First run:     Open http://localhost:' + PORT + '/admin to create your password.');
      }
    }
    if (LAN_MODE) {
      for (const ip of getLanAddresses()) {
        console.log(`  Network URL:   http://${ip}:${PORT}/`);
      }
    }
    console.log('');
  });
}

start().catch((err) => {
  console.error('[shelf] Fatal startup error:', err);
  process.exit(1);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
