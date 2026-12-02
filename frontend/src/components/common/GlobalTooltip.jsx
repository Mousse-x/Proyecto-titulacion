import { useCallback, useEffect, useRef, useState } from 'react';

/*
 * Tooltips rápidos y legibles en toda la aplicación (H6.3).
 *
 * Reemplaza el tooltip nativo del navegador (lento y poco visible) por uno propio:
 *  - aparece a los 300 ms al pasar el cursor y al instante al llegar con el teclado;
 *  - usa el atributo `title` existente, o `aria-label` en botones que solo muestran un ícono;
 *  - se oculta con Esc, al hacer clic, al desplazarse o al salir del elemento.
 */
const SELECTOR = '[title], [data-tooltip], button[aria-label], a[aria-label]';
const HOVER_DELAY = 300;

function tooltipText(el) {
  if (el.dataset.tooltip) return el.dataset.tooltip;
  if (el.dataset.tipTitle) return el.dataset.tipTitle;
  const title = el.getAttribute('title');
  if (title) return title;
  // aria-label solo para botones/enlaces sin texto visible (íconos).
  const visibleText = (el.textContent || '').replace(/[✕×↻⋯…]/g, '').trim();
  if (visibleText.length <= 1) return el.getAttribute('aria-label') || '';
  return '';
}

export default function GlobalTooltip() {
  const [tip, setTip] = useState(null);
  const current = useRef(null);
  const timer = useRef(null);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    const el = current.current;
    if (el && el.dataset.tipTitle !== undefined) {
      if (!el.hasAttribute('title')) el.setAttribute('title', el.dataset.tipTitle);
      delete el.dataset.tipTitle;
    }
    current.current = null;
    setTip(null);
  }, []);

  const show = useCallback((el, delay) => {
    const text = tooltipText(el);
    if (!text) return;
    clearTimeout(timer.current);
    // Quita el title mientras se muestra para que no aparezca también el nativo.
    const title = el.getAttribute('title');
    if (title) {
      el.dataset.tipTitle = title;
      el.removeAttribute('title');
    }
    current.current = el;
    timer.current = setTimeout(() => {
      if (current.current !== el || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      const below = r.top < 48;
      setTip({
        text,
        left: Math.min(Math.max(r.left + r.width / 2, 12), window.innerWidth - 12),
        top: below ? r.bottom + 8 : r.top - 8,
        below,
      });
    }, delay);
  }, []);

  useEffect(() => {
    const onOver = (e) => {
      const el = e.target.closest?.(SELECTOR);
      if (!el || el === current.current) return;
      hide();
      show(el, HOVER_DELAY);
    };
    const onOut = (e) => {
      const el = current.current;
      if (el && !el.contains(e.relatedTarget)) hide();
    };
    const onFocus = (e) => {
      const el = e.target.closest?.(SELECTOR);
      if (!el || !el.matches(':focus-visible')) return;
      hide();
      show(el, 0);
    };
    const onKey = (e) => { if (e.key === 'Escape') hide(); };

    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', hide, true);
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('pointerdown', hide);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', hide, true);
      hide();
    };
  }, [hide, show]);

  if (!tip) return null;
  return (
    <div
      className={`app-tooltip${tip.below ? ' below' : ''}`}
      role="tooltip"
      style={{ left: tip.left, top: tip.top }}
    >
      {tip.text}
    </div>
  );
}
