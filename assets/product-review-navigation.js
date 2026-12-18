(() => {
  if (window.productReviewNavigationInitialized) return;
  window.productReviewNavigationInitialized = true;

  document.addEventListener('click', (event) => {
    const trigger = event.composedPath().find(node => node instanceof Element &&
      node.matches('ryviu-widget-total, #ryviu-widget-total-id'));
    if (!trigger || !trigger.closest('.productView, .main-product-information')) return;
    // Product recommendation cards have their own rating links.
    if (trigger.closest('.product-item, .product, .card')) return;

    const panel = document.querySelector('[data-product-review-tabs] [data-review-tab]');
    if (!panel) return;
    const section = panel.closest('[data-product-review-tabs]');
    const tab = section.querySelector('[data-review-tab-link]');
    const toggle = panel.querySelector('.toggleLink, .toggle-link');
    const visible = element => element && element.getClientRects().length > 0;
    let target;

    event.preventDefault();
    event.stopImmediatePropagation();
    if (visible(tab)) {
      tab.click();
      target = tab;
    } else if (toggle) {
      const state = toggle.closest('.toggle-title') || toggle;
      // Ella uses is-open on the link; the other theme uses its title wrapper.
      const open = toggle.classList.contains('is-open') || state.classList.contains('is-open') ||
        toggle.classList.contains('show-mobile') || panel.querySelector('.toggle-content.is-show');
      if (!open) toggle.click();
      target = toggle;
    } else {
      return;
    }

    // Measure only after switching panels, since the preceding content can shrink.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const top = target.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: Math.max(0, top), behavior:
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }));
  }, true);
})();
