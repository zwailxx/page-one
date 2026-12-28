(async () => {
  const STORE = 'k:' + location.pathname;
  const KEY = /^[A-Za-z0-9_-]{43}$/;
  const closed = () => { document.body.textContent = 'Закрыто'; };
  const store = {
    get() { try { return sessionStorage.getItem(STORE); } catch { return null; } },
    set(v) { try { sessionStorage.setItem(STORE, v); } catch {} },
    del() { try { sessionStorage.removeItem(STORE); } catch {} }
  };
  // Новый ключ в уже открытой вкладке: перечитать страницу
  const watch = () => addEventListener('hashchange', () => {
    if (KEY.test(location.hash.slice(1))) location.reload();
  });
  watch();

  const fromUrl = location.hash.slice(1);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (fromUrl) store.del();
  const text = fromUrl || store.get();
  if (!text || !KEY.test(text)) return closed();

  try {
    const raw = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/') + '='), c => c.charCodeAt(0));
    const res = await fetch('data.bin', { cache: 'no-cache' });
    if (!res.ok) throw new Error('load');
    const data = new Uint8Array(await res.arrayBuffer());
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
    const html = new TextDecoder().decode(plain);
    store.set(text);
    document.open();
    document.write(html);
    document.close();
    watch();
  } catch {
    closed();
  }
})();
