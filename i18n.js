// AuraLit homepage (video relighting diffusion model): English / 中文 switch.
// Static text carries its Chinese in data-zh; generated text uses T(en, zh).
(function () {
  var l = null;
  try { l = new URLSearchParams(location.search).get('lang'); } catch (e) {}
  if (l !== 'zh' && l !== 'en') { try { l = localStorage.getItem('auralit-lang'); } catch (e) {} }
  l = 'en'; // 2026-11-23: Chinese version disabled for now (data-zh kept for later)
  window.LANG = l;
  window.T = function (en, zh) { return l === 'zh' ? zh : en; };
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
  window.applyLang = function () {
    if (l === 'zh') document.querySelectorAll('[data-zh]').forEach(function (el) { el.innerHTML = el.getAttribute('data-zh'); });
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.lang === l);
      b.addEventListener('click', function () {
        if (b.dataset.lang === l) return;
        try { localStorage.setItem('auralit-lang', b.dataset.lang); } catch (e) {}
        var u = new URL(location.href); u.searchParams.set('lang', b.dataset.lang); location.href = u.toString();
      });
    });
  };
})();
