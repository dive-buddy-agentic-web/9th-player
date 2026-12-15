/* =========================================================================
   9TH PLAYER — PWA glue
   Registers the offline service worker (http/https only) and exposes a
   tiny install hook. Everything is optional: the game runs from a plain
   file:// open, a static server, GitHub Pages, or a Capacitor WebView.
   ========================================================================= */
(function (global) {
  'use strict';
  var NP = global.NP || (global.NP = {});
  var isHttp = location.protocol === 'http:' || location.protocol === 'https:';

  if (isHttp && 'serviceWorker' in navigator) {
    global.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { /* offline still works: files are local */ });
    });
  }

  var deferredPrompt = null;
  global.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
  });

  NP.pwa = {
    canInstall: function () { return !!deferredPrompt; },
    install: function () {
      if (!deferredPrompt) return Promise.resolve(false);
      deferredPrompt.prompt();
      return deferredPrompt.userChoice.then(function () { deferredPrompt = null; return true; });
    },
    standalone: function () {
      return (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
             global.navigator.standalone === true;
    }
  };
})(window);
