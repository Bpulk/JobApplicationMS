import { useCallback, useEffect, useRef } from 'react';

const CONTROL_SELECTOR = 'input, select, textarea';

function spokenText(node) {
  if (!node) return '';
  const copy = node.cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove());
  copy.querySelectorAll('[role="img"][aria-label]').forEach((el) => {
    el.replaceWith(`${el.getAttribute('aria-label')}: `);
  });
  return copy.textContent.replace(/\s+/g, ' ').trim();
}

function linkError(el, shown) {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
}

/**
 * Synchronizes native :user-invalid (with fallback for older browsers) to
 * aria-invalid, aria-describedby, and an in-scope polite live region.
 */
export function useAccessibleFormValidation(formRef, resetKey) {
  const announcerRef = useRef(null);

  const syncForm = useCallback(() => {
    const form = formRef.current;
    if (!form) return;
    form.querySelectorAll(CONTROL_SELECTOR).forEach((el) => {
      el.classList.remove('user-invalid-fallback');
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
    });
    if (announcerRef.current) announcerRef.current.textContent = '';
  }, [formRef]);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports?.('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();
    let announceTimer;
    let announcedField;

    const announceError = (el) => {
      const errorEl = el.dataset.error ? document.getElementById(el.dataset.error) : null;
      const announcer = announcerRef.current;
      if (!errorEl || !announcer) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(errorEl);
      }, 500);
    };

    const isControlInvalid = (el) => {
      if (supportsUserInvalid) return el.matches(':user-invalid');
      return el.classList.contains('user-invalid-fallback');
    };

    const syncAria = (el, shouldAnnounce = false, forceInvalid = false) => {
      if (!el?.matches?.(CONTROL_SELECTOR)) return;
      const invalid = forceInvalid || isControlInvalid(el);
      if (invalid) {
        if (shouldAnnounce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el && announcerRef.current) {
          clearTimeout(announceTimer);
          announcerRef.current.textContent = '';
        }
      }
    };

    const updateFallbackClass = (el, eventType) => {
      if (supportsUserInvalid || !el?.checkValidity) return;
      if (eventType === 'invalid') {
        dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
        el.classList.toggle('user-invalid-fallback', !el.validity.valid);
        return;
      }
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      if (eventType === 'input' || eventType === 'change') {
        state.hasInteracted = true;
        dirtyState.set(el, state);
        if (state.hasBlurred) el.classList.toggle('user-invalid-fallback', !el.validity.valid);
      } else if (eventType === 'blur') {
        state.hasBlurred = true;
        dirtyState.set(el, state);
        if (state.hasInteracted) el.classList.toggle('user-invalid-fallback', !el.validity.valid);
      }
    };

    syncForm();

    const onBlur = (event) => {
      updateFallbackClass(event.target, 'blur');
      syncAria(event.target, true);
    };
    const onInput = (event) => {
      updateFallbackClass(event.target, 'input');
      if (event.target.hasAttribute?.('aria-invalid')) syncAria(event.target);
    };
    const onChange = (event) => {
      updateFallbackClass(event.target, 'change');
      syncAria(event.target, true);
    };
    const onInvalid = (event) => {
      updateFallbackClass(event.target, 'invalid');
      announced.add(event.target);
      syncAria(event.target, false, true);
    };
    const onReset = () => {
      setTimeout(syncForm);
    };

    form.addEventListener('blur', onBlur, true);
    form.addEventListener('input', onInput);
    form.addEventListener('change', onChange, true);
    form.addEventListener('invalid', onInvalid, true);
    form.addEventListener('reset', onReset, true);

    return () => {
      clearTimeout(announceTimer);
      form.removeEventListener('blur', onBlur, true);
      form.removeEventListener('input', onInput);
      form.removeEventListener('change', onChange, true);
      form.removeEventListener('invalid', onInvalid, true);
      form.removeEventListener('reset', onReset, true);
    };
  }, [formRef, syncForm, resetKey]);

  return { announcerRef, syncForm };
}
