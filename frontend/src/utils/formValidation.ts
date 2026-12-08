const dirtyState = new WeakMap<
  HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  { hasInteracted: boolean; hasBlurred: boolean }
>();

let initialized = false;

function isFormControl(
  el: EventTarget | null,
): el is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  return (
    el instanceof HTMLElement &&
    el.matches('input, select, textarea') &&
    'checkValidity' in el
  );
}

/**
 * Synchronizes :user-invalid with aria-invalid on interaction boundaries (blur/focus/input)
 * and provides a WeakMap-backed fallback when :user-invalid is unsupported.
 */
export function initAccessibleValidation(): void {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');

  if (supportsUserInvalid) {
    const syncAria = (el: EventTarget | null) => {
      if (!isFormControl(el)) return;
      if (el.matches(':user-invalid')) {
        el.setAttribute('aria-invalid', 'true');
      } else {
        el.removeAttribute('aria-invalid');
      }
    };

    document.addEventListener('blur', (e) => syncAria(e.target), true);
    document.addEventListener('focus', (e) => syncAria(e.target), true);
    document.addEventListener('input', (e) => {
      const target = e.target;
      if (isFormControl(target) && target.getAttribute('aria-invalid') === 'true') {
        syncAria(target);
      }
    });
    return;
  }

  const updateFallbackState = (
    input: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  ) => {
    const valid = input.checkValidity();
    input.classList.toggle('user-invalid-fallback', !valid);
    input.classList.toggle('user-valid-fallback', valid);
    if (!valid) {
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.removeAttribute('aria-invalid');
    }
  };

  document.addEventListener(
    'blur',
    (e) => {
      const input = e.target;
      if (!isFormControl(input)) return;
      const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      state.hasBlurred = true;
      dirtyState.set(input, state);
      if (state.hasInteracted) {
        updateFallbackState(input);
      }
    },
    true,
  );

  const onInputOrChange = (e: Event) => {
    const input = e.target;
    if (!isFormControl(input)) return;
    const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
    state.hasInteracted = true;
    dirtyState.set(input, state);
    if (state.hasBlurred) {
      updateFallbackState(input);
    }
  };

  document.addEventListener('input', onInputOrChange, true);
  document.addEventListener('change', onInputOrChange, true);
}

/**
 * Fallback for browsers without <dialog closedby="any"> support (e.g., Safari).
 */
export function attachDialogLightDismissFallback(dialog: HTMLDialogElement): void {
  if ('closedBy' in HTMLDialogElement.prototype) return;

  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isInside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!isInside) {
      dialog.close();
    }
  });
}
