(() => {
  if (window.productReviewNavigationInitialized) return;
  window.productReviewNavigationInitialized = true;

  function openReviews() {
    const panel = document.querySelector('[data-product-review-tabs] [data-review-tab]');
    if (!panel) return;
    const section = panel.closest('[data-product-review-tabs]');
    const tab = section.querySelector('[data-review-tab-link]');
    const toggle = panel.querySelector('.toggleLink, .toggle-link');
    let target;
    if (tab?.getClientRects().length) {
      tab.click();
      target = tab;
    } else if (toggle) {
      const state = toggle.closest('.toggle-title') || toggle;
      const open = toggle.classList.contains('is-open') || state.classList.contains('is-open') ||
        toggle.classList.contains('show-mobile') || panel.querySelector('.toggle-content.is-show');
      if (!open) toggle.click();
      target = toggle;
    } else {
      return;
    }

    requestAnimationFrame(() => requestAnimationFrame(() => {
      const top = target.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: Math.max(0, top), behavior:
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }));
  }

  document.addEventListener('click', event => {
    if (!event.target.closest('[data-review-trigger]') || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    openReviews();
  });
  if (location.hash === '#customer-reviews') {
    if (document.readyState === 'complete') openReviews();
    else window.addEventListener('load', openReviews, { once: true });
  }
})();
