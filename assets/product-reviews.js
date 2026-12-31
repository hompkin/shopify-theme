if (!customElements.get('hompkin-reviews')) {
  customElements.define('hompkin-reviews', class extends HTMLElement {
    connectedCallback() {
      if (this.list) {
        if (this.covers) this.resize.observe(this.covers);
        return;
      }
      this.list = this.querySelector('[data-list]');
      if (!this.list) return;
      this.entries = [
        ...this.list.children,
        ...(this.querySelector('[data-rest]')?.content.children || [])
      ];
      this.filter = this.querySelector('[data-filter]');
      this.sort = this.querySelector('[data-sort]');
      this.more = this.querySelector('[data-more]');
      this.limit = 10;
      this.photos = this.entries.flatMap(entry => [...entry.querySelectorAll('[data-url]')]);
      this.covers = this.querySelector('.hp-covers');
      this.viewer = this.querySelector('dialog');

      this.addEventListener('change', () => this.render());
      this.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        if (button === this.more) {
          this.render(this.limit + 10);
        } else if (button.dataset.score) {
          this.filter.value = button.dataset.score;
          this.render();
        } else if (button.dataset.photo) {
          const index = this.photos.findIndex(photo => photo.dataset.photo === button.dataset.photo);
          if (index < 0) return;
          this.showPhoto(index);
          this.viewer.showModal();
        } else if (button.dataset.step) {
          this.showPhoto(this.index + Number(button.dataset.step));
        } else if (button.hasAttribute('data-close')) {
          this.viewer.close();
        }
      });
      if (this.covers) {
        this.resize = new ResizeObserver(() => this.fitCovers());
        this.resize.observe(this.covers);
      }
      this.viewer.addEventListener('click', event => {
        if (event.target === this.viewer) this.viewer.close();
      });
      this.viewer.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') this.showPhoto(this.index - 1);
        if (event.key === 'ArrowRight') this.showPhoto(this.index + 1);
      });
      const full = this.viewer.querySelector('[data-full]');
      full.addEventListener('touchstart', event => {
        this.startX = event.touches[0].clientX;
      }, { passive: true });
      full.addEventListener('touchend', event => {
        const dx = event.changedTouches[0].clientX - this.startX;
        if (Math.abs(dx) > 50) this.showPhoto(this.index - Math.sign(dx));
      });
      this.render();
    }

    disconnectedCallback() {
      this.resize?.disconnect();
    }

    fitCovers() {
      if (!this.covers.clientWidth) return;
      const covers = [...this.covers.children];
      const visible = Math.min(covers.length, Math.max(1, Math.floor((this.covers.clientWidth + 8) / 86)));
      const remaining = this.entries.filter(entry => entry.querySelector('[data-url]')).length - visible;
      covers.forEach((button, index) => {
        button.hidden = index >= visible;
        if (index === visible - 1 && remaining > 0) button.dataset.extra = '+' + remaining;
        else delete button.dataset.extra;
      });
    }

    render(limit = 10) {
      this.limit = limit;
      const filter = this.filter.value;
      const sort = this.sort.value;
      const items = this.entries.filter(entry => {
        if (filter === 'images') return entry.querySelector('[data-url]');
        return filter === 'all' || entry.dataset.rating === filter;
      });
      items.sort((a, b) => {
        if (sort === 'images') {
          const difference = b.querySelectorAll('[data-url]').length - a.querySelectorAll('[data-url]').length;
          if (difference) return difference;
        }
        const order = Date.parse(b.dataset.created) - Date.parse(a.dataset.created);
        return sort === 'oldest' ? -order : order;
      });
      this.list.replaceChildren(...items.slice(0, limit));
      this.querySelector('[data-range]').textContent =
        `Showing 1 - ${this.list.childElementCount} of ${items.length} ${items.length === 1 ? 'review' : 'reviews'}`;
      if (this.more) this.more.hidden = limit >= items.length;
    }

    showPhoto(index) {
      const total = this.photos.length;
      this.index = (index + total) % total;
      const photo = this.photos[this.index];
      this.viewer.querySelector('[data-full]').src = photo.dataset.url;
      this.viewer.querySelector('[data-caption]').textContent =
        `${photo.closest('article').querySelector('strong').textContent} · ${this.index + 1} / ${total}`;
      this.viewer.querySelectorAll('[data-step]').forEach(button => button.hidden = total < 2);
    }
  });
}
