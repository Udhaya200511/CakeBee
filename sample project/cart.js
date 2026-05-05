class CartManager {
  constructor() {
    this.cartItems = JSON.parse(localStorage.getItem('cakebeeCart')) || [];
    this.updateDisplay();
    this.bindEvents();
  }

  save() {
    localStorage.setItem('cakebeeCart', JSON.stringify(this.cartItems));
  }

  ensureToastRoot() {
    let root = document.getElementById('toastRoot');
    if (root) return root;

    root = document.createElement('div');
    root.id = 'toastRoot';
    root.className = 'toast-root';
    root.setAttribute('aria-live', 'polite');
    root.setAttribute('aria-relevant', 'additions');
    document.body.appendChild(root);
    return root;
  }

  toast(message, variant = 'info', timeoutMs = 2800) {
    const root = this.ensureToastRoot();

    const toast = document.createElement('div');
    toast.className = `toast toast--${variant}`;
    toast.setAttribute('role', variant === 'error' ? 'alert' : 'status');

    const msg = document.createElement('div');
    msg.className = 'toast__msg';
    msg.textContent = message;

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast__close';
    close.setAttribute('aria-label', 'Close');
    close.textContent = 'x';

    const remove = () => {
      toast.classList.remove('is-show');
      setTimeout(() => toast.remove(), 180);
    };

    close.addEventListener('click', remove);

    toast.appendChild(msg);
    toast.appendChild(close);
    root.appendChild(toast);

    // Avoid stack explosion.
    const all = root.querySelectorAll('.toast');
    if (all.length > 4) all[0].remove();

    requestAnimationFrame(() => toast.classList.add('is-show'));
    window.setTimeout(remove, timeoutMs);
  }

  ensureModalRoot() {
    let root = document.getElementById('modalRoot');
    if (root) return root;

    root = document.createElement('div');
    root.id = 'modalRoot';
    root.className = 'modal-root';
    document.body.appendChild(root);
    return root;
  }

  showModal({ title, message, primaryText = 'OK' } = {}) {
    const root = this.ensureModalRoot();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const dialog = document.createElement('div');
    dialog.className = 'modal';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('tabindex', '-1');

    const head = document.createElement('div');
    head.className = 'modal__head';

    const h = document.createElement('h3');
    h.className = 'modal__title';
    h.textContent = title || 'Message';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'modal__close';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.textContent = 'x';

    head.appendChild(h);
    head.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'modal__body';
    body.textContent = message || '';

    const foot = document.createElement('div');
    foot.className = 'modal__foot';

    const primary = document.createElement('button');
    primary.type = 'button';
    primary.className = 'btn modal__primary';
    primary.textContent = primaryText;

    foot.appendChild(primary);

    dialog.appendChild(head);
    dialog.appendChild(body);
    dialog.appendChild(foot);
    overlay.appendChild(dialog);
    root.appendChild(overlay);

    const previousActive = document.activeElement;

    const cleanup = () => {
      overlay.classList.remove('is-open');
      setTimeout(() => overlay.remove(), 160);
      document.removeEventListener('keydown', onKeyDown);
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus();
      }
    };

    const onKeyDown = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup();
      }
    };

    overlay.addEventListener('click', e => {
      if (e.target === overlay) cleanup();
    });
    closeBtn.addEventListener('click', cleanup);
    primary.addEventListener('click', cleanup);
    document.addEventListener('keydown', onKeyDown);

    // Paint + focus.
    requestAnimationFrame(() => {
      overlay.classList.add('is-open');
      dialog.focus();
    });
  }

  escapeHtml(value) {
    const text = (value ?? '').toString();
    return text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  formatMoney(value) {
    const rupee = '\u20B9';
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return `${rupee}0`;
    const rounded = Math.round(n);
    return `${rupee}${rounded.toLocaleString('en-IN')}`;
  }

  addToCart(name, priceText) {
    const rawPrice = (priceText ?? '').toString();
    const price = Number(rawPrice.replace(/[^0-9.]/g, ''));
    if (!name || !price) {
      this.toast('Invalid item.', 'error');
      return;
    }

    const item = this.cartItems.find(i => i.name === name);
    item ? item.qty++ : this.cartItems.push({ name, price, qty: 1 });

    this.save();
    this.updateDisplay();
    this.toast(`${name} added to cart (${this.formatMoney(price)})`, 'success');
  }

  getTotalCount() {
    return this.cartItems.reduce((sum, i) => sum + i.qty, 0);
  }

  getTotalAmount() {
    return this.cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  }

  changeQty(name, delta) {
    const item = this.cartItems.find(i => i.name === name);
    if (!item) return;

    const nextQty = Number(item.qty) + Number(delta);
    if (!Number.isFinite(nextQty)) return;

    if (nextQty <= 0) {
      this.cartItems = this.cartItems.filter(i => i.name !== name);
      this.toast(`${name} removed.`, 'info');
    } else {
      item.qty = nextQty;
    }

    this.save();
    this.updateDisplay();
  }

  removeItem(name) {
    const before = this.cartItems.length;
    this.cartItems = this.cartItems.filter(i => i.name !== name);
    if (this.cartItems.length === before) return;

    this.save();
    this.updateDisplay();
    this.toast(`${name} removed.`, 'info');
  }

  clearCart(notify = false) {
    this.cartItems = [];
    this.save();
    this.updateDisplay();
    if (notify) this.toast('Cart cleared.', 'info');
  }

  renderOrderRow(item) {
    const encoded = encodeURIComponent(item.name);
    const safeName = this.escapeHtml(item.name);
    const qty = Number(item.qty) || 0;
    const subtotal = (Number(item.price) || 0) * qty;

    return `<div class="order-row">
  <span class="item-name" title="${safeName}">${safeName}</span>
  <div class="item-qty">
    <div class="qty-stepper" aria-label="Quantity">
      <button class="qty-btn" type="button" data-cart-action="dec" data-name="${encoded}" aria-label="Decrease quantity">-</button>
      <span class="qty-value" aria-label="Quantity">${qty}</span>
      <button class="qty-btn" type="button" data-cart-action="inc" data-name="${encoded}" aria-label="Increase quantity">+</button>
    </div>
  </div>
  <span class="item-price">${this.formatMoney(subtotal)}</span>
  <button class="remove-btn item-remove" type="button" data-cart-action="remove" data-name="${encoded}">Remove</button>
</div>`;
  }

  updateDisplay() {
    const totalCount = this.getTotalCount();
    const totalAmount = this.getTotalAmount();

    // Floating cart button (all pages)
    const cart = document.getElementById('floatingCart');
    const countEl = cart?.querySelector('.cart-total');
    const amountEl = cart?.querySelector('.cart-amount');

    if (cart && countEl && amountEl) {
      if (totalCount === 0) {
        cart.classList.add('hidden');
        countEl.textContent = 'No items';
        amountEl.textContent = this.formatMoney(0);
      } else {
        cart.classList.remove('hidden');
        countEl.textContent = `${totalCount} item${totalCount > 1 ? 's' : ''} in cart`;
        amountEl.textContent = this.formatMoney(totalAmount);
      }
    }

    // Orders page cart list
    const container = document.getElementById('cartItemsContainer');
    const emptyEl = document.getElementById('ordersEmpty');
    const headerEl = document.querySelector('.order-header');

    if (container) {
      if (this.cartItems.length) {
        container.innerHTML = this.cartItems.map(i => this.renderOrderRow(i)).join('');
        if (emptyEl) emptyEl.hidden = true;
        if (headerEl) headerEl.hidden = false;
      } else {
        container.innerHTML = '';
        if (emptyEl) emptyEl.hidden = false;
        if (headerEl) headerEl.hidden = true;
      }
    }

    // Summary totals (orders page)
    const itemCountEl = document.getElementById('orderItemCount');
    if (itemCountEl) itemCountEl.textContent = String(totalCount);

    const subtotalEl = document.getElementById('orderSubtotal');
    if (subtotalEl) subtotalEl.textContent = this.formatMoney(totalAmount);

    const totalEl = document.getElementById('orderTotal');
    if (totalEl) totalEl.textContent = this.formatMoney(totalAmount);

    const placeBtn = document.querySelector('.place-order-btn');
    if (placeBtn) placeBtn.disabled = totalCount === 0;
  }

  placeOrder() {
    if (!this.getTotalCount()) {
      this.toast('Cart is empty.', 'info');
      return;
    }

    const form = document.getElementById('checkoutForm');
    if (form && typeof form.reportValidity === 'function' && !form.reportValidity()) {
      this.toast('Please fill delivery details.', 'error', 3200);
      return;
    }

    const total = this.formatMoney(this.getTotalAmount());
    this.toast(`Order placed! Total: ${total}`, 'success', 4200);
    this.showModal({
      title: 'Order placed',
      message: `Thanks! Your order total is ${total}.`,
      primaryText: 'Done',
    });

    this.clearCart(false);
    if (form) form.reset();
  }

  bindEvents() {
    document.addEventListener('click', e => {
      const actionEl = e.target.closest('[data-cart-action]');
      if (actionEl) {
        const action = actionEl.dataset.cartAction;
        if (action === 'clear') {
          this.clearCart(true);
          return;
        }

        const encodedName = actionEl.dataset.name || '';
        const name = encodedName ? decodeURIComponent(encodedName) : '';
        if (!name) return;

        if (action === 'inc') this.changeQty(name, 1);
        if (action === 'dec') this.changeQty(name, -1);
        if (action === 'remove') this.removeItem(name);
        return;
      }

      if (e.target.classList.contains('add-to-cart-btn')) {
        const card = e.target.closest('.cake-card');
        if (!card) return;
        this.addToCart(
          card.querySelector('.cake-name')?.textContent.trim(),
          card.querySelector('.price')?.textContent.trim()
        );
      }
    });

    // Floating cart action: go to Orders (or scroll to checkout form on Orders).
    document.getElementById('proceedToPayBtn')?.addEventListener('click', () => {
      const checkoutForm = document.getElementById('checkoutForm');
      if (checkoutForm) {
        checkoutForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
        checkoutForm.querySelector('input, textarea, select, button')?.focus();
        return;
      }
      window.location.href = 'orders.html';
    });

    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', e => {
        e.preventDefault();
        this.placeOrder();
      });
    } else {
      document.querySelector('.place-order-btn')?.addEventListener('click', () => this.placeOrder());
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.cartManager = new CartManager();
});
