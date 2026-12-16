// claude-shim.js: stands in for the two Claude-artifact services the page uses, so it runs as a plain web page.
//   claude.use('db')        -> a small Firestore-style database kept in this browser's IndexedDB
//                              (doc(path).get/set, collection(path).limit(n).get) for games played here.
//   claude.use('downloads') -> save({filename, data: Blob}) as an ordinary browser download.
// Load it before the page's main script. Without it the page still works, keeping the diary in localStorage only.
(function () {
  const DB_NAME = 'seer-risk-db', STORE = 'docs';
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(STORE, mode), s = t.objectStore(STORE);
      let out;
      Promise.resolve(fn(s, v => { out = v; })).catch(rej);
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
    });
  }
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const db = {
    doc(path) {
      return {
        async get() { const v = await tx('readonly', async (s, put) => put(await req(s.get(path)))); return { exists: v !== undefined, id: path.split('/').pop(), data: () => v }; },
        async set(v) { await tx('readwrite', s => { s.put(JSON.parse(JSON.stringify(v)), path); }); }
      };
    },
    collection(path) {
      let lim = Infinity;
      const q = {
        limit(n) { lim = n; return q; },
        async get() {
          const pre = path + '/', range = IDBKeyRange.bound(pre, pre + '\uffff');
          const [keys, vals] = await tx('readonly', async (s, put) => put([await req(s.getAllKeys(range)), await req(s.getAll(range))]));
          const docs = [];
          for (let i = 0; i < keys.length && docs.length < lim; i++) {
            if (keys[i].slice(pre.length).includes('/')) continue;
            const v = vals[i];
            docs.push({ id: keys[i].slice(pre.length), exists: true, data: () => v });
          }
          return { docs, size: docs.length, empty: !docs.length };
        }
      };
      return q;
    }
  };
  const downloads = {
    async save({ filename, data }) {
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
      const a = document.createElement('a'); a.href = url; a.download = filename || 'download';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  };
  window.claude = {
    async use(name) {
      if (name === 'db') { if (!window.indexedDB) return null; await open(); return db; }
      if (name === 'downloads') return downloads;
      return null;
    }
  };
})();
