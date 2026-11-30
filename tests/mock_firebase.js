/* Firebase Realtime Database simulado (só o que o Cercado usa), sem internet.
   As abas do mesmo navegador dividem o "banco" pelo localStorage e se avisam pelo BroadcastChannel.
   Ao fechar/sair da aba, o onDisconnect apaga a presença, como no Firebase de verdade. */
(() => {
  const KEY = "mockfb", bus = new BroadcastChannel("mockfb");
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const parts = p => p.split("/").filter(Boolean);
  const get = (tree, path) => parts(path).reduce((n, k) => (n && typeof n === "object") ? n[k] : undefined, tree);
  function write(path, val) {
    const tree = load(), ks = parts(path); let n = tree;
    for (let i = 0; i < ks.length - 1; i++) { if (!n[ks[i]] || typeof n[ks[i]] !== "object") n[ks[i]] = {}; n = n[ks[i]]; }
    if (val === null) delete n[ks[ks.length - 1]]; else n[ks[ks.length - 1]] = JSON.parse(JSON.stringify(val));
    // sala vazia some, como no Firebase
    const prune = (o) => { for (const k in o) if (o[k] && typeof o[k] === "object") { prune(o[k]); if (!Object.keys(o[k]).length) delete o[k]; } };
    prune(tree);
    localStorage.setItem(KEY, JSON.stringify(tree)); bus.postMessage("chg"); notify();
  }
  const stamp = v => { const x = JSON.parse(JSON.stringify(v)); for (const k in x) if (x[k] && x[k][".sv"] === "timestamp") x[k] = Date.now(); return x; };
  class Snap { constructor(key, v) { this.key = key; this.v = v; }
    val() { return this.v === undefined ? null : this.v; } exists() { return this.v !== undefined && this.v !== null; }
    hasChild(k) { return !!(this.v && typeof this.v === "object" && k in this.v); }
    forEach(f) { if (this.v && typeof this.v === "object") for (const k of Object.keys(this.v).sort()) if (f(new Snap(k, this.v[k])) === true) return true; return false; } }
  const listeners = new Set(), pending = new Map(); // path -> onDisconnect
  function notify() { setTimeout(() => listeners.forEach(l => { const v = l.path === ".info/connected" ? true : get(load(), l.path); const j = JSON.stringify(v); if (j !== l.last) { l.last = j; l.cb(new Snap(parts(l.path).pop(), v)); } }), 0); }
  bus.onmessage = notify;
  class Ref { constructor(path) { this.path = path; }
    child(k) { return new Ref(this.path + "/" + k); }
    once() { return Promise.resolve(new Snap(parts(this.path).pop(), get(load(), this.path))); }
    on(ev, cb) { const l = { path: this.path, cb, last: "\u0000inicio" }; listeners.add(l); notify(); return cb; }
    off(ev, cb) { for (const l of [...listeners]) if (l.path === this.path && (!cb || l.cb === cb)) listeners.delete(l); }
    set(v) { const x = stamp(v); window.__maxPres = Math.max(window.__maxPres || 0, (x.p || "").length); write(this.path, x); return Promise.resolve(); }
    remove() { write(this.path, null); return Promise.resolve(); }
    onDisconnect() { const path = this.path; return { remove() { pending.set(path, 1); return Promise.resolve(); }, cancel() { pending.delete(path); return Promise.resolve(); } }; } }
  window.addEventListener("pagehide", () => { for (const p of pending.keys()) write(p, null); pending.clear(); });
  const db = { ref: p => new Ref(p) };
  const app = { database: () => db };
  window.firebase = { apps: [], initializeApp() { this.apps.push(app); return app; }, app: () => app, database: { ServerValue: { TIMESTAMP: { ".sv": "timestamp" } } } };
})();
