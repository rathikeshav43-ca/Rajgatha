// Automatic save to a folder, in addition to the browser storage the game already uses.
//   Android app (Capacitor + @capacitor/filesystem): Documents/Rajgatha/rajgatha-save.json, no prompts.
//     That folder survives uninstalling the app, so a reinstall can restore progress.
//   Chrome/Edge on PC (File System Access API): the player picks a folder once (Settings → Save folder);
//     after that every save also writes rajgatha-save.json there. Browsers ask once per session to allow it.
//   Other browsers: no folder access exists, so the existing browser autosave + Export remain.
// Writes are debounced (2 s) and also flushed when the app goes to the background. The file is the same JSON
// as Export, so it can be imported anywhere. Restore uses the game's own validate13 → applyState13 path.
const SaveFolder45 = (() => {
  const FILE = 'rajgatha-save.json', DIR = 'Rajgatha';
  const fs = () => window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.Filesystem;
  const mode = fs() ? 'app' : ('showDirectoryPicker' in window ? 'picker' : 'none');
  let timer = 0, dirHandle = null, lastStatus = '', lastWrite = 0;
  const status = t => { lastStatus = t; };

  // ---- remembered folder handle (picker mode) ----
  const idb = (fn) => new Promise((res, rej) => { const r = indexedDB.open('rajgatha-folder45', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => rej(r.error);
    r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), q = fn(st); tx.oncomplete = () => res(q?.result); tx.onerror = () => rej(tx.error); }; });
  const loadHandle = async () => { try { dirHandle = await idb(st => st.get('dir')) || null; } catch (e) { dirHandle = null; } };
  const permitted = async (ask) => { if (!dirHandle) return false; const o = {mode: 'readwrite'};
    if (await dirHandle.queryPermission?.(o) === 'granted') return true; return ask ? (await dirHandle.requestPermission?.(o)) === 'granted' : false; };

  async function write() {
    const raw = JSON.stringify(state, null, 2);
    try {
      if (mode === 'app') {
        await fs().writeFile({path: `${DIR}/${FILE}`, data: raw, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true});
        status('Saved to Documents/Rajgatha'); lastWrite = Date.now(); return true;
      }
      if (mode === 'picker' && await permitted(false)) {
        const fh = await dirHandle.getFileHandle(FILE, {create: true}), w = await fh.createWritable();
        await w.write(raw); await w.close(); status('Saved to folder “' + dirHandle.name + '”'); lastWrite = Date.now(); return true;
      }
    } catch (e) { status('Folder save failed: ' + (e.message || e)); }
    return false;
  }
  function queue() { if (mode === 'none' || (mode === 'picker' && !dirHandle)) return; clearTimeout(timer); timer = setTimeout(write, 2000); }

  async function choose() {
    if (mode !== 'picker') { notify(mode === 'app' ? 'Saves go to Documents/Rajgatha automatically.' : 'This browser cannot save to a folder. Use Export, the Android app, or Chrome/Edge on a PC.'); return; }
    try { dirHandle = await window.showDirectoryPicker({id: 'rajgatha', mode: 'readwrite', startIn: 'documents'});
      await idb(st => st.put(dirHandle, 'dir')); if (await write()) notify('Autosave folder set: ' + dirHandle.name); }
    catch (e) { if (e.name !== 'AbortError') notify('Folder not set: ' + e.message); }
  }
  // Restore from the folder file (Android app: e.g. after a reinstall). Only offered when it is ahead of the current game.
  async function offerRestore() {
    if (mode !== 'app') return;
    try {
      const r = await fs().readFile({path: `${DIR}/${FILE}`, directory: 'DOCUMENTS', encoding: 'utf8'}), raw = r.data;
      const saved = JSON.parse(raw), ahead = (saved.q || 0) > (state.q || 0) || ((saved.q || 0) === (state.q || 0) && (saved.step || 0) > (state.step || 0));
      if (!ahead || !confirm('A saved game was found in Documents/Rajgatha (further along than this one). Restore it?')) return;
      applyState13(validate13(saved)); save(); restoreFight13?.(); notify('Progress restored from Documents/Rajgatha.');
    } catch (e) { /* no file yet */ }
  }
  const label = () => mode === 'app' ? 'Automatic · Documents/Rajgatha' : mode === 'picker' ? (dirHandle ? 'Folder: ' + dirHandle.name + (lastStatus ? ' · ' + lastStatus.replace(/^Saved to folder.*$/, 'saved') : '') : 'Not set · choose a folder') : 'Not available in this browser';

  // picker mode: the browser forgets the permission between sessions; ask again on the first click/tap.
  addEventListener('pointerdown', async function once() { removeEventListener('pointerdown', once, true); if (mode === 'picker' && dirHandle && await permitted(true)) queue(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) { clearTimeout(timer); timer = 0; write(); } });
  if (mode === 'picker') loadHandle(); else if (mode === 'app') setTimeout(offerRestore, 1500);
  globalThis.rgSaveFolder = {queue};
  return {mode, choose, write, queue, label, status: () => lastStatus, lastWrite: () => lastWrite};
})();
