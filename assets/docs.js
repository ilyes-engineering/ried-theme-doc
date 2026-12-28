// Mobile sidebar, light/dark toggle (remembered), and click-to-zoom screenshots.
(() => {
  const root = document.documentElement;
  try {
    const saved = localStorage.getItem('ried-docs-theme');
    if (saved) root.dataset.theme = saved;
  } catch {}

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-action]');
    if (t?.dataset.action === 'menu') document.body.classList.toggle('nav-open');
    if (t?.dataset.action === 'theme') {
      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      try { localStorage.setItem('ried-docs-theme', root.dataset.theme); } catch {}
    }
    const img = e.target.closest('img.shot');
    if (img) {
      const d = document.createElement('dialog');
      d.className = 'zoom';
      d.innerHTML = `<img src="${img.currentSrc || img.src}" alt="">`;
      d.addEventListener('click', () => d.close());
      d.addEventListener('close', () => d.remove());
      document.body.append(d);
      d.showModal();
    }
    if (document.body.classList.contains('nav-open') && e.target.closest('.side a')) document.body.classList.remove('nav-open');
  });
})();
