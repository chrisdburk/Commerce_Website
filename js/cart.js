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

  /* ---- Checkout page rendering ---- */
  function renderCheckout() {
    var main = document.getElementById('checkoutMain');
    if (!main) return; // not the checkout page

    var cart = loadCart();
    var empty = document.getElementById('checkoutEmpty');
    var confirm = document.getElementById('checkoutConfirm');

    // Don't override the confirmation view once shown
    if (confirm && confirm.style.display === 'block') return;

    if (cart.length === 0) {
      main.style.display = 'none';
      if (empty) empty.style.display = 'block';
      return;
    }

    if (empty) empty.style.display = 'none';
    main.style.display = 'flex';

    var summary = document.getElementById('checkoutSummary');
    if (summary) {
      var html = '';
      cart.forEach(function (item) {
        html +=
          '<div class="d-flex justify-content-between align-items-start py-2" style="border-bottom:1px solid rgba(107,66,38,0.1);">' +
            '<div style="padding-right:0.5rem;">' +
              '<div class="cart-line-name">' + item.name + '</div>' +
              '<div class="cart-line-price">' + formatMoney(item.price) + ' × ' + item.qty + '</div>' +
            '</div>' +
            '<div class="cart-line-subtotal">' + formatMoney(item.price * item.qty) + '</div>' +
          '</div>';
      });
      summary.innerHTML = html;
    }

    var total = formatMoney(cartTotal());
    var sub = document.getElementById('coSubtotal');
    var tot = document.getElementById('coTotal');
    if (sub) sub.textContent = total;
    if (tot) tot.textContent = total;
  }

  function makeOrderNumber() {
    var n = (loadCart().reduce(function (s, i) { return s + i.qty; }, 0) * 37 +
             new Date().getTime() % 10000);
    return '#GM-' + String(n % 100000).padStart(5, '0');
  }

  function wireCheckoutForm() {
    var form = document.getElementById('checkoutForm');
    if (!form) return;

    // Toggle shipping fields based on delivery method
    var shipFields = document.getElementById('shipFields');
    function updateShipVisibility() {
      var pickup = document.getElementById('delPickup');
      if (shipFields) shipFields.style.display = (pickup && pickup.checked) ? 'none' : 'flex';
    }
    var radios = form.querySelectorAll('input[name="delivery"]');
    radios.forEach(function (r) { r.addEventListener('change', updateShipVisibility); });
    updateShipVisibility();

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (loadCart().length === 0) { renderCheckout(); return; }

      // Basic validation — required contact fields always; address only when shipping
      var required = ['coFirst', 'coLast', 'coEmail', 'coPhone'];
      var pickup = document.getElementById('delPickup');
      if (!(pickup && pickup.checked)) {
        required = required.concat(['coAddress', 'coCity', 'coState', 'coZip']);
      }

      var valid = true;
      required.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var ok = el.value.trim() !== '' && !(el.type === 'email' && !el.checkValidity());
        el.classList.toggle('is-invalid', !ok);
        if (!ok) valid = false;
      });
      if (!valid) {
        form.querySelector('.is-invalid').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      // Success — capture details, show confirmation, clear cart
      var orderNum = makeOrderNumber();
      var total = formatMoney(cartTotal());
      var email = document.getElementById('coEmail').value.trim();

      var confirmEl = document.getElementById('checkoutConfirm');
      var main = document.getElementById('checkoutMain');
      document.getElementById('confirmOrderNum').textContent = orderNum;
      document.getElementById('confirmEmail').textContent = email;
      document.getElementById('confirmTotal').textContent = total;

      clearCart();
      if (main) main.style.display = 'none';
      if (confirmEl) confirmEl.style.display = 'block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---- Event wiring ---- */
  document.addEventListener('DOMContentLoaded', function () {
    renderCart();
    renderCheckout();
    wireCheckoutForm();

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
          if (loadCart().length > 0) {
            window.location.href = 'checkout.html';
          }
        }
      });
    }
  });
})();
