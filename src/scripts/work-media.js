(function () {
  var images = document.querySelectorAll('.images');
  var imageObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      } else {
        entry.target.classList.remove('visible');
      }
    });
  }, { threshold: 0.1 });

  images.forEach(function (img) {
    imageObserver.observe(img);
  });

  document.querySelectorAll('.myVideo').forEach(function (video) {
    video.addEventListener('click', function () {
      if (video.muted) {
        video.muted = false;
        video.volume = 1.0;
      }
    });
  });

  var videos = document.querySelectorAll('#detail_container video, .works-container video');

  var scriptPaused = new WeakSet();
  var wasPlaying = new WeakMap();

  function ensureVideoSource(video) {
    var pending = video.getAttribute('data-src');
    if (pending && !video.getAttribute('src')) {
      video.setAttribute('src', pending);
      video.load();
    }
  }

  var videoObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var video = entry.target;
      if (entry.isIntersecting) {
        ensureVideoSource(video);
        if (scriptPaused.has(video) && wasPlaying.get(video)) {
          scriptPaused.delete(video);
          var playPromise = video.play();
          if (playPromise && playPromise.catch) playPromise.catch(function () {});
        }
      } else {
        wasPlaying.set(video, !video.paused && !video.ended);
        if (!video.paused) {
          scriptPaused.add(video);
          video.pause();
        }
      }
    });
  }, { rootMargin: '200px 0px', threshold: 0.01 });

  videos.forEach(function (video) {
    videoObserver.observe(video);
  });

  var flipbooks = document.querySelectorAll('.flipbook iframe[data-src]');
  if (flipbooks.length) {
    var flipObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var iframe = entry.target;
        if (!iframe.getAttribute('src')) {
          iframe.setAttribute('src', iframe.getAttribute('data-src'));
        }
        flipObserver.unobserve(iframe);
      });
    }, { rootMargin: '300px 0px' });
    flipbooks.forEach(function (iframe) {
      flipObserver.observe(iframe);
    });
  }
})();
