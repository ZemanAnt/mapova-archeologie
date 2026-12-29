(() => {
  const button = document.getElementById('viewer-load');
  if (!button) return;
  button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.title = 'Interaktivní 3D LiDAR prohlížeč hradiště Stará Kouřim';
    frame.src = '/lokality/stara-kourim.html?embed=1';
    frame.allow = 'fullscreen';
    frame.allowFullscreen = true;
    document.getElementById('viewer-start').replaceWith(frame);
    document.getElementById('viewer-status').textContent = 'Prohlížeč načítá a ověřuje data modelu. Stav přenosu je zobrazen přímo v prohlížeči.';
    frame.focus();
  }, {once:true});
})();
