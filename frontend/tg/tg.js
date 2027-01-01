/* ---------- Telegram WebApp bridge ----------
   Thin wrapper over window.Telegram.WebApp. When the page is opened OUTSIDE Telegram (e.g. a browser during
   development) TG.inside is false and these calls are safe no-ops, so the app still renders. */
const TG = (() => {
  const wa = (window.Telegram && window.Telegram.WebApp) || null;
  const inside = !!(wa && wa.initData);
  return {
    wa, inside,
    initData: wa ? wa.initData : '',
    initDataUnsafe: (wa && wa.initDataUnsafe) || {},
    ready() { try { wa && wa.ready(); } catch (e) {} },
    expand() { try { wa && wa.expand(); } catch (e) {} },
    disableVertical() { try { wa && wa.disableVerticalSwipes && wa.disableVerticalSwipes(); } catch (e) {} },
    colorScheme() { return (wa && wa.colorScheme) || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'); },
    themeParams() { return (wa && wa.themeParams) || {}; },
    onTheme(fn) { try { wa && wa.onEvent && wa.onEvent('themeChanged', fn); } catch (e) {} },
    haptic(kind) {
      try {
        if (!wa || !wa.HapticFeedback) return;
        if (kind === 'light' || kind === 'medium' || kind === 'heavy') wa.HapticFeedback.impactOccurred(kind);
        else if (kind === 'error' || kind === 'success' || kind === 'warning') wa.HapticFeedback.notificationOccurred(kind);
        else wa.HapticFeedback.selectionChanged();
      } catch (e) {}
    },
    back: {
      _fn: null,
      _on() { const fn = TG.back._fn; if (fn) { TG.haptic('light'); fn(); } },
      show(fn) {
        this._fn = fn;
        try {
          if (!wa || !wa.BackButton) return;
          // offClick needs the same function that was registered, so one fixed handler is used for every screen.
          wa.BackButton.offClick(TG.back._on);
          wa.BackButton.onClick(TG.back._on);
          wa.BackButton.show();
        } catch (e) {}
      },
      hide() {
        this._fn = null;
        try { wa && wa.BackButton && wa.BackButton.hide(); } catch (e) {}
      },
    },
    openLink(url) { try { if (inside && wa.openLink) { wa.openLink(url); return; } } catch (e) {} window.open(url, '_blank', 'noopener'); },
    close() { try { wa && wa.close(); } catch (e) {} },
  };
})();

/* Map Telegram's theme params onto our CSS variables so the Mini App blends with the user's Telegram theme
   while keeping the Deutsch Kompass brand (navy / red / gold stay fixed; only surfaces follow Telegram). */
function applyTgTheme() {
  const root = document.documentElement;
  root.setAttribute('data-theme', TG.colorScheme() === 'dark' ? 'dark' : 'light');
  const tp = TG.themeParams();
  if (tp && tp.bg_color) root.style.setProperty('--tg-bg', tp.bg_color);
  if (tp && tp.secondary_bg_color) root.style.setProperty('--tg-bg2', tp.secondary_bg_color);
  // Keep our own brand tokens for ink/accents; only adopt Telegram's background when present.
  if (tp && tp.bg_color) root.style.setProperty('--bg', tp.bg_color);
  if (tp && tp.secondary_bg_color) root.style.setProperty('--card', tp.secondary_bg_color);
}
