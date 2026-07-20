/* ===== Golden Meadow — Simple Shopping Cart =====
   Client-side cart persisted to localStorage. No backend required.
   Product cards opt in with a ".add-to-cart" button carrying
   data-id, data-name, and data-price attributes plus a quantity input. */

(function () {
  'use strict';

  var STORAGE_KEY = 'gm_cart';

  /* ---- Storage helpers ---- */
  function loadCart() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }

  function formatMoney(amount) {
    return '$' + amount.toFixed(2);
  }

  /* ---- Cart operations ---- */
  function addItem(id, name, price, qty) {
    var cart = loadCart();
    var existing = cart.find(function (i) { return i.id === id; });
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ id: id, name: name, price: price, qty: qty });
    }
    saveCart(cart);
    renderCart();
  }

  function updateQty(id, qty) {
    var cart = loadCart();
    var item = cart.find(function (i) { return i.id === id; });
    if (!item) return;
    item.qty = qty;
    if (item.qty <= 0) {
      cart = cart.filter(function (i) { return i.id !== id; });
    }
    saveCart(cart);
    renderCart();
  }

  function removeItem(id) {
    saveCart(loadCart().filter(function (i) { return i.id !== id; }));
    renderCart();
  }

  function clearCart() {
    saveCart([]);
    renderCart();
  }

  function cartCount() {
    return loadCart().reduce(function (sum, i) { return sum + i.qty; }, 0);
  }

  function cartTotal() {
    return loadCart().reduce(function (sum, i) { return sum + i.price * i.qty; }, 0);
  }

  /* ---- Rendering ---- */
  function renderCart() {
    var cart = loadCart();

    // Badge
    var badge = document.getElementById('cartBadge');
    if (badge) {
      var count = cartCount();
      badge.textContent = count;
      badge.style.display = count > 0 ? 'inline-block' : 'none';
    }

    // Drawer body
    var body = document.getElementById('cartBody');
    var footer = document.getElementById('cartFooter');
    if (!body) return;

    if (cart.length === 0) {
      body.innerHTML =
        '<div class="text-center py-5">' +
        '<div style="font-size:3rem;">🧺</div>' +
        '<p class="mt-2" style="color:var(--text-mid);">Your cart is empty.</p>' +
        '<p style="color:var(--text-mid); font-size:0.9rem;">Add some bees, supplies, or crochet to get started!</p>' +
        '</div>';
      if (footer) footer.style.display = 'none';
      return;
    }

    var html = '';
    cart.forEach(function (item) {
      html +=
        '<div class="cart-line d-flex align-items-start gap-2 py-3">' +
          '<div class="flex-grow-1">' +
            '<div class="cart-line-name">' + item.name + '</div>' +
            '<div class="cart-line-price">' + formatMoney(item.price) + ' each</div>' +
            '<div class="input-group input-group-sm cart-qty-group mt-2">' +
              '<button class="btn btn-qty" type="button" data-action="dec" data-id="' + item.id + '">−</button>' +
              '<input class="form-control text-center cart-qty-input" type="text" readonly value="' + item.qty + '" aria-label="Quantity">' +
              '<button class="btn btn-qty" type="button" data-action="inc" data-id="' + item.id + '">+</button>' +
            '</div>' +
          '</div>' +
          '<div class="text-end">' +
            '<div class="cart-line-subtotal">' + formatMoney(item.price * item.qty) + '</div>' +
            '<button class="btn btn-link p-0 cart-remove" type="button" data-action="remove" data-id="' + item.id + '">Remove</button>' +
          '</div>' +
        '</div>';
    });
    body.innerHTML = html;

    if (footer) {
      footer.style.display = 'block';
      var totalEl = document.getElementById('cartTotal');
      if (totalEl) totalEl.textContent = formatMoney(cartTotal());
    }
  }

  /* ---- Event wiring ---- */
  document.addEventListener('DOMContentLoaded', function () {
    renderCart();

    // Add-to-cart buttons on product cards
    document.querySelectorAll('.add-to-cart').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        var name = btn.getAttribute('data-name');
        var price = parseFloat(btn.getAttribute('data-price'));
        var wrap = btn.closest('.buy-controls');
        var qtyInput = wrap ? wrap.querySelector('.qty-input') : null;
        var qty = qtyInput ? parseInt(qtyInput.value, 10) : 1;
        if (isNaN(qty) || qty < 1) qty = 1;

        addItem(id, name, price, qty);
        if (qtyInput) qtyInput.value = 1;

        // Open the cart drawer
        var offcanvasEl = document.getElementById('cartDrawer');
        if (offcanvasEl && window.bootstrap) {
          bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl).show();
        }

        // Brief button feedback
        var original = btn.innerHTML;
        btn.innerHTML = 'Added ✓';
        btn.disabled = true;
        setTimeout(function () {
          btn.innerHTML = original;
          btn.disabled = false;
        }, 900);
      });
    });

    // Quantity steppers on product cards (+/-)
    document.querySelectorAll('.buy-controls').forEach(function (wrap) {
      var input = wrap.querySelector('.qty-input');
      if (!input) return;
      var dec = wrap.querySelector('[data-step="dec"]');
      var inc = wrap.querySelector('[data-step="inc"]');
      if (dec) dec.addEventListener('click', function () {
        var v = parseInt(input.value, 10) || 1;
        if (v > 1) input.value = v - 1;
      });
      if (inc) inc.addEventListener('click', function () {
        var v = parseInt(input.value, 10) || 1;
        input.value = v + 1;
      });
    });

    // Delegated events inside the cart drawer
    var drawer = document.getElementById('cartDrawer');
    if (drawer) {
      drawer.addEventListener('click', function (e) {
        var el = e.target.closest('[data-action]');
        if (!el) return;
        var action = el.getAttribute('data-action');
        var id = el.getAttribute('data-id');
        var cart = loadCart();
        var item = cart.find(function (i) { return i.id === id; });

        if (action === 'remove') {
          removeItem(id);
        } else if (action === 'inc' && item) {
          updateQty(id, item.qty + 1);
        } else if (action === 'dec' && item) {
          updateQty(id, item.qty - 1);
        } else if (action === 'clear') {
          clearCart();
        } else if (action === 'checkout') {
          var total = formatMoney(cartTotal());
          alert('Thank you! Your order totaling ' + total +
                ' is ready.\n\nThis demo store does not process payments yet — ' +
                'please use the Contact page to finalize your order and we\'ll send an invoice.');
        }
      });
    }
  });
})();
