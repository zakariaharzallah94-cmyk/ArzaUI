// Version appli : installation sur l'écran d'accueil, jeu gardé sur le téléphone, écran qui reste allumé.
(() => {
  const seul = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true, tactile = matchMedia('(pointer: coarse)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); let invite = null, b = null;
  document.documentElement.classList.toggle('appli', seul);
  const montrer = () => { if (seul || b || !(invite || (ios && tactile))) return; const t = document.getElementById('titre'); if (!t) return;
    b = Object.assign(document.createElement('button'), { type: 'button', id: 'installer', textContent: 'Installer l’appli' }); b.addEventListener('click', installer); t.append(b); };
  const installer = async () => { if (invite) { const i = invite; invite = null; i.prompt(); if ((await i.userChoice).outcome === 'accepted') b.remove(); return; }
    let d = document.getElementById('aideAppli'); if (!d) { d = document.createElement('div'); d.id = 'aideAppli'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Installer l’appli');
      d.innerHTML = '<div><img src="/app/icone-192.png" alt="" width="96" height="96"><ol><li>Ouvre cette page dans <b>Safari</b></li><li>Touche <b>Partager</b> <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 6.500 12 2.800l4 3.700M7.500 10H5.500v11h13V10h-2"/></svg></li><li>Choisis <b>Sur l’écran d’accueil</b></li></ol><button type="button" class="pinceau">Compris</button></div>';
      d.querySelector('button').addEventListener('click', () => { d.hidden = true; }); document.body.append(d); } d.hidden = false; };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e; montrer(); }); addEventListener('appinstalled', () => b?.remove());
  montrer();
  let garde = null; const eveille = async () => { if (document.hidden || garde || !window.__bl?.mods?.joueur || window.__bl.mods.joueur.etat === 'titre') return; try { garde = await navigator.wakeLock?.request('screen'); garde?.addEventListener('release', () => { garde = null; }); } catch {} };
  document.addEventListener('visibilitychange', eveille); setInterval(eveille, 4000);
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then((r) => {
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.gardes) window.__gardes = e.data; });
    const f = () => (window.__bl?.pret ? r.active.postMessage('tout') : setTimeout(f, 1000)); f(); navigator.storage?.persist?.().catch(() => {});
  }).catch(() => {});
})();
