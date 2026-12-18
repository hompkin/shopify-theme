(() => {
  const cacheKey = 'user-delivery-location-key';

  function readLocation() {
    try {
      const raw = document.cookie.split('; ').find(value => value.startsWith(`${cacheKey}=`));
      return raw ? JSON.parse(decodeURIComponent(raw.slice(cacheKey.length + 1))) : null;
    } catch {
      return null;
    }
  }

  function saveLocation(location) {
    document.cookie = `${cacheKey}=${encodeURIComponent(JSON.stringify(location))};max-age=43200;path=/;SameSite=Lax`;
  }

  function zipcodeCategory(zipcode) {
    const zip = String(zipcode || '').trim();
    const first = Number(zip[0]);
    const firstTwo = Number(zip.slice(0, 2));
    if (firstTwo >= 90 && firstTwo <= 92) return '1';
    if (first === 8 || first === 9) return '2';
    if (first >= 5 && first <= 7) return '3';
    return '4';
  }

  class DeliveryTimePreview extends HTMLElement {
    connectedCallback() {
      if (this.initialized) return;
      const configElement = this.querySelector('[data-delivery-config]');
      if (!configElement) return;
      this.initialized = true;
      try {
        this.config = JSON.parse(configElement.textContent) || {};
      } catch {
        this.config = {};
      }
      this.country = this.querySelector('[data-delivery-country]');
      this.zipcode = this.querySelector('[data-delivery-zipcode]');
      this.update = this.querySelector('[data-delivery-update]');
      this.prefixElement = this.querySelector('[data-delivery-prefix]');
      this.address = this.querySelector('[data-delivery-address]');
      this.time = this.querySelector('[data-delivery-time]');

      this.country.addEventListener('change', () => {
        this.edited = true;
        this.zipcode.value = '';
        this.syncInputs();
        this.renderSelection();
        this.persistSelection();
      });
      this.zipcode.addEventListener('input', () => {
        this.edited = true;
        this.syncInputs();
        this.renderSelection();
      });
      this.zipcode.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          if (!this.update.disabled) this.update.click();
        }
      });
      this.update.addEventListener('click', () => {
        this.edited = true;
        this.renderSelection();
        this.persistSelection();
      });
      this.querySelector('[data-delivery-contact]').addEventListener('click', event => {
        const chat = document.querySelector('#ShopifyChat')?.shadowRoot?.querySelector('.chat-toggle');
        if (chat) {
          event.preventDefault();
          chat.click();
        }
      });
      this.syncInputs();
      this.render({ country_code2: '', zipcode: '', city: '' });
      this.loadLocation();
    }

    countryCode() {
      return this.country.value.match(/\b[A-Z]{2}\b/)?.[0] || '';
    }

    syncInputs() {
      const isUS = this.countryCode() === 'US';
      this.zipcode.hidden = !isUS;
      this.zipcode.disabled = !isUS;
      this.update.hidden = !isUS;
      this.update.disabled = !/^\d{5}(-\d{4})?$/.test(this.zipcode.value.trim());
    }

    selection() {
      return { country_code2: this.countryCode(), zipcode: this.zipcode.value.trim(), city: '' };
    }

    renderSelection() {
      this.render(this.selection());
    }

    persistSelection() {
      if (this.countryCode() !== 'US' || !this.update.disabled) saveLocation(this.selection());
    }

    render(location) {
      const code = location.country_code2 || '';
      const zip = location.zipcode || '';
      const rules = this.config[code] || this.config.XXX;
      const time = typeof rules === 'string' ? rules : rules?.[zipcodeCategory(zip)] || rules?.['4'] || rules?.default || '';
      const option = Array.from(this.country.options).find(item => item.value.match(/\b[A-Z]{2}\b/)?.[0] === code);
      const country = option?.textContent.trim() || code;
      this.prefixElement.textContent = code && time
        ? this.config.prefix_title || 'Free Shipping to'
        : this.config.prefix_title_unknown || 'Delivery time is';
      this.address.textContent = code
        ? zip && location.city ? `${zip.split('-')[0]} - ${location.city}`
          : zip ? `${country} - ${zip.split('-')[0]}` : location.city || country
        : '';
      this.time.textContent = `${code && time ? ': ' : ''}${time}`;
    }

    async loadLocation() {
      let location = readLocation();
      if (!location?.country_code2) {
        try {
          const response = await fetch('https://ip.hompkin.com/', { signal: AbortSignal.timeout(5000) });
          if (!response.ok) return;
          const data = await response.json();
          if (data.status !== 'success' || !data.countryCode) return;
          location = { country_code2: data.countryCode, zipcode: data.zip || '', city: data.city || '' };
          // A slow IP lookup must not overwrite a destination entered by the customer.
          if (this.edited) return;
          saveLocation(location);
        } catch {
          return;
        }
      }
      if (this.edited || !this.isConnected) return;
      const option = Array.from(this.country.options).find(item => item.value.match(/\b[A-Z]{2}\b/)?.[0] === location.country_code2);
      if (option) this.country.value = option.value;
      this.syncInputs();
      this.render(location);
    }
  }

  if (!customElements.get('delivery-time-preview')) {
    customElements.define('delivery-time-preview', DeliveryTimePreview);
  }
})();
