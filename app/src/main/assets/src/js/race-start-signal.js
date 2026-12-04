export function createStartSignal(root) {
  const doc = root.ownerDocument;
  const count = root.querySelector('.start-count');
  const announcement = doc.getElementById('race-start-announcement');
  let lastPhase = null, lastLanguage;

  return phase => {
    const language = doc.documentElement.lang;
    if (phase === lastPhase && language === lastLanguage) return;
    lastPhase = phase;
    lastLanguage = language;
    root.hidden = phase == null;
    if (root.hidden) {
      announcement.textContent = '';
      return;
    }
    const english = language === 'en';
    const digit = doc.createElement('span');
    digit.textContent = phase === 0 ? (english ? 'GO' : '出发') : String(phase);
    count.replaceChildren(digit);
    root.dataset.phase = String(phase);
    announcement.textContent = phase === 3
      ? (english ? 'Race starts in three seconds.' : '三秒后发车。')
      : digit.textContent;
  };
}
