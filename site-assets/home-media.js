(function () {
  function prepareCard(card) {
    var preview = card.querySelector('.gif');
    if (!preview || card.classList.contains('preview-ready') || card.dataset.previewPrepared === '1') return;
    card.dataset.previewPrepared = '1';
    var pending = preview.getAttribute('data-src');
    if (pending && !preview.getAttribute('src')) {
      preview.setAttribute('src', pending);
      if (preview.tagName === 'VIDEO') preview.load();
    }
    function markReady() {
      card.classList.add('preview-ready');
    }
    if (preview.tagName === 'VIDEO') {
      if (preview.readyState >= 2) markReady();
      else {
        preview.addEventListener('loadeddata', markReady, { once: true });
        preview.addEventListener('error', markReady, { once: true });
      }
    } else if (preview.complete && preview.naturalWidth > 0) {
      markReady();
    } else {
      preview.addEventListener('load', markReady, { once: true });
      preview.addEventListener('error', markReady, { once: true });
    }
  }

  var cards = document.querySelectorAll('.work, .tomato_work, .not_available_work');
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) prepareCard(entry.target);
    });
  }, { rootMargin: '240px 0px' });

  cards.forEach(function (card) {
    observer.observe(card);
    card.addEventListener('pointerenter', function () {
      prepareCard(card);
    });
  });
})();
