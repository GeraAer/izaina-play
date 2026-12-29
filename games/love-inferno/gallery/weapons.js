(() => {
  const video = document.querySelector('video');
  const play = document.querySelector('.play');
  const guns = [...document.querySelectorAll('[data-gun]')];
  const captions = document.querySelectorAll('[data-desc]');
  if (!video.canPlayType('video/mp4')) return;

  video.controls = false;
  play.hidden = false;
  const start = () => {
    play.hidden = true;
    video.controls = true;
    video.play().catch(error => {
      // Switching a clip cancels the previous request.
      if (error.name !== 'AbortError') play.hidden = false;
    });
  };
  play.addEventListener('click', () => {
    start();
    video.focus({ preventScroll: true });
  });
  video.addEventListener('ended', () => {
    play.hidden = false;
    video.controls = false;
  });
  for (const link of guns) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (!link.hasAttribute('aria-current')) {
        for (const gun of guns) gun.removeAttribute('aria-current');
        link.setAttribute('aria-current', 'true');
        for (const caption of captions) caption.hidden = caption.dataset.desc !== link.dataset.gun;
        video.poster = './footage/' + link.dataset.gun + '.webp';
        video.src = link.href;
      } else {
        video.currentTime = 0;
      }
      start();
    });
    link.addEventListener('keydown', event => {
      if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      const next = guns[(guns.indexOf(link) + direction + guns.length) % guns.length];
      next.focus();
      next.click();
    });
  }
})();
