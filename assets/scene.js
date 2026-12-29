(() => {
  const toggle = document.querySelector('[data-lang]');
  const copy = Array.from(document.querySelectorAll('[data-zh]'), el => ({
    el, en: el.textContent, zh: el.dataset.zh,
  }));
  const key = 'izaina-language';
  let lang = navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  try {
    const saved = sessionStorage.getItem(key);
    if (saved === 'zh' || saved === 'en') lang = saved;
  } catch { /* Storage is optional, including in privacy modes. */ }
  function setLanguage() {
    const chinese = lang === 'zh';
    document.documentElement.lang = chinese ? 'zh-CN' : 'en';
    for (const phrase of copy) phrase.el.textContent = phrase[lang];
    toggle.textContent = chinese ? 'EN' : '中文';
    toggle.lang = chinese ? 'en' : 'zh-CN';
    toggle.setAttribute('aria-label', chinese ? 'English' : '切换至中文');
    toggle.hidden = false;
  }
  toggle.addEventListener('click', () => {
    lang = lang === 'en' ? 'zh' : 'en';
    try { sessionStorage.setItem(key, lang); } catch { /* Local display still changes. */ }
    setLanguage();
  });
  setLanguage();
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try {
      const saved = sessionStorage.getItem(key);
      if (saved === 'zh' || saved === 'en') lang = saved;
      setLanguage();
    } catch { /* The local language still works without storage. */ }
  });

  // Keep the original celestial gate, drawing once per layout instead of
  // repainting a full-screen canvas for as long as the catalogue is open.
  const canvas = document.querySelector('#world');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const draw = () => {
    const {width, height} = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 1.5, 2100 / width, 1700 / height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let seed = 28;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const center = document.querySelector('.gate h1').getBoundingClientRect();
    const x = width * .5;
    const y = center.y - canvas.getBoundingClientRect().y + center.height * .5;
    const radius = Math.min(width * .35, center.height * 2.25);
    const haze = ctx.createRadialGradient(x, y, 0, x, y, Math.max(width, height) * .65);
    haze.addColorStop(0, '#853f816e');
    haze.addColorStop(.6, '#5129631a');
    haze.addColorStop(1, '#25163100');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 450; i++) {
      const px = rand() * width, py = rand() * height;
      const r = .25 + rand() ** 6 * 1.5;
      if (Math.abs(px - x) < width * .24 && Math.abs(py - y) < center.height * .52) continue;
      ctx.fillStyle = i % 5 ? '#d4c2ff86' : '#ffe5c99e';
      ctx.fillRect(px, py, r, r);
      if (r > 1.68) {
        ctx.fillRect(px - 3, py, 7, 1);
        ctx.fillRect(px, py - 5, 1, 11);
      }
    }
    ctx.translate(x, y);
    ctx.strokeStyle = '#f7d2ff2b';
    for (const size of [.83, .87, 1]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * size, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 120; i++) {
      ctx.rotate(Math.PI / 60);
      ctx.beginPath();
      ctx.moveTo(radius, 0);
      ctx.lineTo(radius + (i % 10 === 9 ? 18 : 4), 0);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffd7ba3b';
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.82, radius * .58, -.14, 0, Math.PI * 2);
    ctx.stroke();
  };
  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  resize.observe(document.querySelector('.gate'));
})();
