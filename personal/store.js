// The private part. Entries are markdown files in a private GitHub repo that only the owner's key can open.
// On the device, the key and every cached file are encrypted with the owner's passphrase.
import { toFile, fromFile, newId, nameOf, isId } from './text.js';

const API = 'https://api.github.com';
const ROUNDS = 600000;
export const REPO = { owner: 'lukenapier', name: 'lucashole-private' };
export const MAX_FILE = 40e6, MAX_SHARE = 9e6;

const enc = new TextEncoder(), dec = new TextDecoder();
const b64url = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const unb64 = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const b64 = (u8) => { const s = b64url(u8).replaceAll('-', '+').replaceAll('_', '/'); return s + '='.repeat((4 - s.length % 4) % 4); };
export class Trouble extends Error { constructor(msg, code) { super(msg); this.code = code; } }

/* ---------- this device's storage ---------- */

let dbp;
const db = () => dbp ||= new Promise((ok, no) => {
  const r = indexedDB.open('lucashole', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('files'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(new Trouble('This browser is not letting the site store anything. Private browsing does that.', 'storage')); };
});
async function idb(store, mode, fn) {
  const d = await db();
  return new Promise((ok, no) => { const tx = d.transaction(store, mode), r = fn(tx.objectStore(store)); tx.oncomplete = () => ok(r?.result); tx.onerror = tx.onabort = () => no(tx.error || new Error('storage')); });
}
const get = (s, k) => idb(s, 'readonly', (o) => o.get(k));
const put = (s, k, v) => idb(s, 'readwrite', (o) => o.put(v, k));
const del = (s, k) => idb(s, 'readwrite', (o) => o.delete(k));

/* ---------- encryption ---------- */

async function keyFrom(pass, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(key, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
}
export const unseal = async (key, box) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.subarray(0, 12) }, key, box.subarray(12)));

/* ---------- state ---------- */

let key = null, token = '', branch = '', checked = false;
const recs = new Map();      // id -> { entry, sha, dirty, gone, at }
const drafts = new Map();    // id -> entry
const urls = new Map();      // media path -> promise of an object URL
const listeners = new Set();
export const status = { state: 'idle', text: '' };
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const tell = () => { for (const fn of listeners) fn(); };
function say(state, text = '') { status.state = state; status.text = text; tell(); }

export const unlocked = () => !!key;
export const entries = () => [...recs.values()].filter((r) => !r.gone).map((r) => r.entry);
export const entry = (id) => { const r = recs.get(id); return r && !r.gone ? r.entry : null; };
export const isWaiting = (id) => !!recs.get(id)?.dirty;
export const waiting = () => [...recs.values()].filter((r) => r.dirty).length;
export const draft = (id) => drafts.get(id);
export const allDrafts = () => [...drafts.values()];

const sealJson = (v) => seal(key, enc.encode(JSON.stringify(v)));
const keepRec = async (id) => put('files', 'e:' + id, await sealJson(recs.get(id)));

/* ---------- getting in ---------- */

export const hasVault = async () => !!(await get('kv', 'vault'));

async function check(tok) {
  const r = await api(`/repos/${REPO.owner}/${REPO.name}`, { token: tok });
  if (r.status === 401) throw new Trouble('GitHub did not accept that key. Copy it again, all of it.', 'key');
  if (r.status === 404 || r.status === 403) throw new Trouble(`That key can't see ${REPO.name}. Check the repo exists and that you picked it under "Only select repositories".`, 'repo');
  if (!r.ok) throw new Trouble(`GitHub answered with an error (${r.status}). Try again in a minute.`, 'github');
  const info = await r.json();
  if (info.private !== true) throw new Trouble(`${REPO.name} is public, so anyone could read it. Nothing will be saved until you make it private on GitHub.`, 'public');
  return info;
}

export async function setUp(tok, pass) {
  tok = tok.trim();
  const info = await check(tok);
  const salt = crypto.getRandomValues(new Uint8Array(16)), k = await keyFrom(pass, salt);
  const box = await seal(k, enc.encode(tok));
  const vault = new Uint8Array(16 + box.length); vault.set(salt); vault.set(box, 16);
  await useVault(vault);
  key = k; token = tok; branch = info.default_branch; checked = true;
  navigator.storage?.persist?.(); sync();
}
// A new vault means a new encryption key, so anything cached under the old one is unreadable.
async function useVault(vault) {
  const old = await get('kv', 'vault');
  if (old && b64url(old) === b64url(vault)) return;
  await idb('files', 'readwrite', (o) => o.clear());
  await del('kv', 'key');
  await put('kv', 'vault', vault);
}
export async function unlock(pass, { stay = false, code = null } = {}) {
  const vault = code ? unb64(code) : await get('kv', 'vault');
  if (!vault || vault.length < 50) throw new Trouble('That link is not complete.', 'link');
  const k = await keyFrom(pass, vault.subarray(0, 16));
  try { token = dec.decode(await unseal(k, vault.subarray(16))); } catch { throw new Trouble('That passphrase is not right.', 'pass'); }
  if (code) await useVault(vault);
  key = k;
  if (stay) await put('kv', 'key', k); else await del('kv', 'key');
  navigator.storage?.persist?.();
  await readLocal(); sync();
}
export async function resume() {
  if (key) return true;
  try {
    const k = await get('kv', 'key'), vault = await get('kv', 'vault');
    if (!k || !vault) return false;
    token = dec.decode(await unseal(k, vault.subarray(16))); key = k;
    await readLocal(); sync(); return true;
  } catch { key = null; return false; }
}
export async function lock() {
  key = null; token = ''; checked = false; media.clear(); recs.clear(); drafts.clear();
  for (const p of urls.values()) p.then((u) => URL.revokeObjectURL(u), () => {});
  urls.clear(); await del('kv', 'key'); say('idle');
}
export async function forget() {
  await lock(); await idb('files', 'readwrite', (o) => o.clear()); await idb('kv', 'readwrite', (o) => o.clear());
}
export const isStaying = async () => !!(await get('kv', 'key'));
// Link for another device. It holds the key, still locked by the passphrase.
export const pairCode = async () => b64url(await get('kv', 'vault'));

async function readLocal() {
  recs.clear(); drafts.clear();
  const keys = await idb('files', 'readonly', (o) => o.getAllKeys());
  const k = key;
  await Promise.all(keys.filter((n) => n[0] !== 'm').map(async (n) => {
    try {
      const v = JSON.parse(dec.decode(await unseal(k, await get('files', n))));
      if (n[0] === 'e') recs.set(n.slice(2), v); else drafts.set(n.slice(2), v);
    } catch { /* unreadable copy: the real one comes from GitHub */ }
  }));
  tell();
}

/* ---------- GitHub ---------- */

async function api(path, { method = 'GET', body, raw = false, token: t = token } = {}) {
  const headers = { accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (t) headers.authorization = 'Bearer ' + t;
  try { return await fetch(API + path, { method, headers, body: body && JSON.stringify(body), cache: 'no-store' }); }
  catch { throw new Trouble('No connection', 'offline'); }
}
const repo = (p) => `/repos/${REPO.owner}/${REPO.name}${p}`;
async function blob(sha) {
  const r = await api(repo('/git/blobs/' + sha), { raw: true });
  if (!r.ok) throw await problem(r);
  return new Uint8Array(await r.arrayBuffer());
}
async function problem(r) {
  if (r.status === 401) return new Trouble('Your GitHub key has expired or was deleted. Make a new one and set this device up again. Your writing is safe.', 'key');
  if (r.status === 403 || r.status === 429) return new Trouble('GitHub refused that. Either the key is missing a permission, or it needs a few minutes before trying again.', 'refused');
  return new Trouble(`GitHub answered with an error (${r.status}).`, 'github');
}
async function putFile(path, bytes, sha, message) {
  const r = await api(repo('/contents/' + path), { method: 'PUT', body: { message, content: b64(bytes), ...(sha ? { sha } : {}) } });
  if (r.status === 409 || r.status === 422) throw new Trouble('changed elsewhere', 'conflict');
  if (!r.ok) throw await problem(r);
  return (await r.json()).content.sha;
}

let media = new Map();       // media path -> sha on GitHub
let running = null, again = false;
export function sync() {
  if (!key) return Promise.resolve();
  if (running) { again = true; return running; }
  return running = (async () => {
    try { do { again = false; await once(); } while (again && key); if (key) say('saved'); }
    catch (e) { if (key) say(e.code === 'offline' ? 'offline' : 'trouble', e.code === 'offline' ? 'Offline. Everything you write is kept on this device until you are back.' : e.message); if (!e.code) console.error(e); }
    finally { running = null; }
  })();
}
async function once() {
  say('busy', waiting() ? 'Saving' : 'Checking');
  if (!checked) { branch = (await check(token)).default_branch; checked = true; }
  const r = await api(repo(`/git/trees/${encodeURIComponent(branch)}?recursive=1`));
  if (!r.ok && r.status !== 409 && r.status !== 404) throw await problem(r);
  const tree = r.ok ? (await r.json()).tree : [];            // an empty repo has no tree yet
  const seen = new Set(), jobs = [];
  for (const f of tree) {
    if (f.type !== 'blob') continue;
    if (f.path.startsWith('media/')) { media.set(f.path, f.sha); continue; }
    const id = /^entries\/(.+)\.md$/.exec(f.path)?.[1];
    if (!id || !isId(id)) continue;
    seen.add(id);
    const rec = recs.get(id);
    if (rec && (rec.sha === f.sha || rec.dirty || Date.now() - (rec.at || 0) < 60000)) continue;
    jobs.push(async () => { const text = dec.decode(await blob(f.sha)); if (!recs.get(id)?.dirty) { recs.set(id, { entry: fromFile(id, text), sha: f.sha }); await keepRec(id); } });
  }
  await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length && key) await jobs.pop()(); }));
  for (const [id, rec] of recs) if (!seen.has(id) && !rec.dirty && Date.now() - (rec.at || 0) > 60000) { recs.delete(id); await del('files', 'e:' + id); }
  tell();
  for (const [id, rec] of [...recs]) if (rec.dirty && key) await push(id, rec);
}
async function push(id, rec) {
  const path = `entries/${id}.md`;
  if (rec.gone) {
    for (const f of rec.entry.media) for (const p of [f.file, f.thumb]) if (p) await removeFile(p, media.get(p));
    if (rec.sha) await removeFile(path, rec.sha);
    recs.delete(id); await del('files', 'e:' + id); tell(); return;
  }
  for (const f of rec.entry.media) for (const p of [f.thumb, f.file]) {
    if (!p || media.has(p)) continue;
    const local = await get('files', 'm:' + p);
    if (!local) continue;
    say('busy', `Uploading ${f.name || 'a file'}`);
    try { media.set(p, await putFile(p, await unseal(key, local), null, 'Add a file')); } catch (e) { if (e.code !== 'conflict') throw e; media.set(p, 'there'); }
  }
  const text = toFile(rec.entry), before = rec.entry;
  try {
    const sha = await putFile(path, enc.encode(text), rec.sha, rec.sha ? 'Edit' : 'Add');
    Object.assign(rec, { sha, at: Date.now(), dirty: rec.entry !== before || !!rec.gone });   // edited again while uploading
    if (rec.dirty) again = true;
    await keepRec(id); tell();
  } catch (e) {
    if (e.code !== 'conflict') throw e;
    await settleConflict(id, rec, text);
  }
}
// Both devices changed the same entry. Keep both: theirs stays put, ours becomes a copy next to it.
async function settleConflict(id, rec, text) {
  const r = await api(repo(`/contents/entries/${id}.md`));
  if (r.status === 404) { rec.sha = undefined; again = true; await keepRec(id); return; }
  if (!r.ok) throw await problem(r);
  const sha = (await r.json()).sha, theirs = dec.decode(await blob(sha));
  if (theirs !== text) {
    const copy = { ...rec.entry, id: newId(), title: nameOf(rec.entry) + ' (other copy)', share: undefined };
    recs.set(copy.id, { entry: copy, dirty: true }); await keepRec(copy.id); again = true;
  }
  recs.set(id, { entry: fromFile(id, theirs), sha }); await keepRec(id); tell();
}
async function removeFile(path, sha) {
  if (!sha || sha === 'there') {
    const r = await api(repo('/contents/' + path)); if (r.status === 404) return; if (!r.ok) throw await problem(r); sha = (await r.json()).sha;
  }
  const r = await api(repo('/contents/' + path), { method: 'DELETE', body: { message: 'Remove', sha } });
  if (r.status === 409 || r.status === 422) return removeFile(path);
  if (!r.ok && r.status !== 404) throw await problem(r);
  media.delete(path); await del('files', 'm:' + path);
}

/* ---------- writing ---------- */

export async function save(e) {
  const rec = recs.get(e.id) || {};                           // same object: an upload may be holding on to it
  Object.assign(rec, { entry: { ...e, updated: new Date().toISOString() }, dirty: true, gone: false });
  recs.set(e.id, rec);
  await keepRec(e.id); await dropDraft(e.id, true); tell(); sync();
}
export async function remove(id) {
  const r = recs.get(id); if (!r) return;
  if (r.entry.share) await unshare(r.entry);
  r.gone = true; r.dirty = true; await keepRec(id); await dropDraft(id, true); tell(); sync();
}
export async function keepDraft(e) { if (!key) return; drafts.set(e.id, e); await put('files', 'd:' + e.id, await sealJson(e)); }
export async function dropDraft(id, kept = false) {
  const d = drafts.get(id);
  if (d && !kept) { const used = new Set((recs.get(id)?.entry.media || []).map((f) => f.file)); for (const f of d.media) if (!used.has(f.file)) { await del('files', 'm:' + f.file); if (f.thumb) await del('files', 'm:' + f.thumb); } }
  drafts.delete(id); await del('files', 'd:' + id);
}

async function shrink(bmp, side, square) {
  const k = square ? side / Math.min(bmp.width, bmp.height) : Math.min(1, side / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(square ? side : bmp.width * k); c.height = Math.round(square ? side : bmp.height * k);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, (c.width - bmp.width * k) / 2, (c.height - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
  return { blob: await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.86)), w: c.width, h: c.height };
}
// Redrawing a photo also drops the hidden location phones put inside it.
export async function addFile(file) {
  const kind = file.type.split('/')[0];
  if (!['image', 'audio', 'video'].includes(kind)) throw new Trouble(`${file.name} is not a photo, song or video.`, 'type');
  const base = 'media/' + newId(), ext = (/\.([a-z0-9]{2,5})$/i.exec(file.name)?.[1] || file.type.split('/')[1] || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const out = { file: `${base}.${ext}`, type: file.type, name: file.name.slice(0, 120) };
  let body = file;
  if (kind === 'image') {
    let bmp; try { bmp = await createImageBitmap(file); } catch { throw new Trouble(`This browser can't open ${file.name}. Try saving it as a JPEG first.`, 'type'); }
    out.w = bmp.width; out.h = bmp.height;
    if (file.type !== 'image/gif') { const big = await shrink(bmp, 2400); body = big.blob; Object.assign(out, { w: big.w, h: big.h, type: 'image/jpeg', file: base + '.jpg' }); }
    out.thumb = base + '-s.jpg';
    await put('files', 'm:' + out.thumb, await seal(key, new Uint8Array(await (await shrink(bmp, 480, true)).blob.arrayBuffer())));
    bmp.close();
  }
  if (body.size > MAX_FILE) throw new Trouble(`${file.name} is ${Math.round(body.size / 1e6)} MB. The limit is ${MAX_FILE / 1e6} MB.`, 'big');
  await put('files', 'm:' + out.file, await seal(key, new Uint8Array(await body.arrayBuffer())));
  return out;
}
async function mediaBytes(path) {
  const local = await get('files', 'm:' + path);
  if (local) try { return await unseal(key, local); } catch { /* fetch it again */ }
  let sha = media.get(path);
  if (!sha || sha === 'there') { const r = await api(repo('/contents/' + path)); if (!r.ok) throw await problem(r); sha = (await r.json()).sha; media.set(path, sha); }
  const bytes = await blob(sha);
  if (key) await put('files', 'm:' + path, await seal(key, bytes)).catch(() => {});
  return bytes;
}
export function mediaUrl(path, type) {
  if (!urls.has(path)) { const p = mediaBytes(path).then((b) => URL.createObjectURL(new Blob([b], { type: path.endsWith('.jpg') ? 'image/jpeg' : type }))); urls.set(path, p); p.catch(() => urls.delete(path)); }
  return urls.get(path);
}

/* ---------- sharing one piece ---------- */
// A locked copy goes into an unlisted gist. The key only exists in the link, after the #, which browsers never send.

export async function share(e) {
  const files = [];
  for (const f of e.media) files.push({ type: f.type, w: f.w, h: f.h, data: b64(await mediaBytes(f.file)) });
  const bytes = enc.encode(JSON.stringify({ v: 1, title: e.title, body: e.body, section: e.section, date: e.date, look: e.look ?? null, seed: e.id, media: files }));
  if (bytes.length > MAX_SHARE * 1.34) throw new Trouble(`This piece is too big to share by link. The limit is about ${MAX_SHARE / 1e6} MB of photos and music.`, 'big');
  const raw = e.share ? unb64(e.share.key) : crypto.getRandomValues(new Uint8Array(16));
  const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
  const body = { description: '', files: { 'piece.txt': { content: b64url(await seal(k, bytes)) } } };
  let r = e.share ? await api('/gists/' + e.share.id, { method: 'PATCH', body }) : null;
  if (!r || r.status === 404) r = await api('/gists', { method: 'POST', body: { ...body, public: false } });
  if (r.status === 403 || r.status === 404) throw new Trouble('Your key is not allowed to make share links. On GitHub, edit the key and set Gists to "Read and write" under Account permissions.', 'gist');
  if (!r.ok) throw await problem(r);
  const s = { id: (await r.json()).id, key: b64url(raw), at: new Date().toISOString() };
  await save({ ...e, share: s });
  return s;
}
export async function unshare(e) {
  const r = await api('/gists/' + e.share.id, { method: 'DELETE' });
  if (!r.ok && r.status !== 404) throw await problem(r);
  await save({ ...e, share: undefined });
}
export const shareLink = (s) => `${location.origin}/#/s/${s.id}/${s.key}`;
export async function openShared(id, code) {
  if (!/^[0-9a-f]{8,64}$/.test(id)) throw new Trouble('This link is not complete.', 'link');
  const r = await api('/gists/' + id, { token: '' });
  if (r.status === 404) throw new Trouble('This piece is no longer shared.', 'gone');
  if (!r.ok) throw new Trouble('GitHub is busy right now. Try the link again in a few minutes.', 'github');
  const f = (await r.json()).files?.['piece.txt'];
  if (!f) throw new Trouble('This piece is no longer shared.', 'gone');
  const text = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
  try {
    const k = await crypto.subtle.importKey('raw', unb64(code), 'AES-GCM', false, ['decrypt']);
    return JSON.parse(dec.decode(await unseal(k, unb64(text))));
  } catch { throw new Trouble('This link is not complete. Ask for it again.', 'link'); }
}
export const blobUrl = (f) => URL.createObjectURL(new Blob([unb64(f.data)], { type: f.type }));
