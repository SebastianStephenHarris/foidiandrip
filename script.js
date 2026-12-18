// foidian.drip cart.
// the cart is just a small object in localStorage (this browser only).
// nothing is sent anywhere. real orders go through email for now.

var PRODUCTS = {
  tee: { name: "logo tee", price: 34 },
  hoodie: { name: "drip hoodie", price: 78 },
  cap: { name: "low cap", price: 28 },
  tote: { name: "grocery tote", price: 22 },
  stickers: { name: "sticker pack", price: 9 },
  poster: { name: "poster print", price: 18 }
};

var STORE_KEY = "foidian-cart";
var memoryCart = {}; // only used if the browser blocks localStorage

function loadCart() {
  var saved = null;
  try {
    saved = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null");
  } catch (e) {
    saved = null;
  }
  if (!saved || typeof saved !== "object") saved = memoryCart;

  // keep only real products with a sensible quantity
  var cart = {};
  for (var id in PRODUCTS) {
    var q = saved[id];
    if (typeof q === "number" && q > 0) cart[id] = Math.floor(q);
  }
  return cart;
}

function saveCart(cart) {
  memoryCart = cart;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(cart));
  } catch (e) {
    // nothing we can do, the in-memory copy still works for this page
  }
}

function countItems(cart) {
  var n = 0;
  for (var id in cart) n += cart[id];
  return n;
}

function showCount(cart) {
  var el = document.getElementById("cartCount");
  if (el) el.textContent = countItems(cart);
}

// ---------- shop page ----------

(function () {
  var cartMsg = document.getElementById("cartMsg");
  if (!cartMsg) return; // not on the shop page

  var cart = loadCart();
  showCount(cart);

  var buttons = document.querySelectorAll(".add");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener("click", function () {
      var id = this.getAttribute("data-id");
      var product = PRODUCTS[id];
      if (!product) return;

      cart[id] = (cart[id] || 0) + 1;
      saveCart(cart);
      showCount(cart);

      cartMsg.textContent = "added " + product.name + " to your cart. ";
      var link = document.createElement("a");
      link.href = "cart.html";
      link.textContent = "view cart";
      cartMsg.appendChild(link);
    });
  }
})();

// ---------- cart page ----------

(function () {
  var rowsEl = document.getElementById("cartRows");
  if (!rowsEl) return; // not on the cart page

  var cart = loadCart();
  var fullEl = document.getElementById("cartFull");
  var emptyEl = document.getElementById("cartEmpty");
  var totalEl = document.getElementById("cartTotal");
  var copyMsg = document.getElementById("copyMsg");

  function render() {
    var html = "";
    var total = 0;
    var shown = 0;

    for (var id in PRODUCTS) {
      var q = cart[id];
      if (!q) continue;
      var p = PRODUCTS[id];
      var line = p.price * q;
      total += line;
      shown += 1;

      html +=
        "<tr>" +
          '<td><span class="cart-item">' + p.name + "</span>" +
          '<span class="cart-each">$' + p.price + " each</span></td>" +
          "<td>" +
            '<span class="qty-box">' +
              '<button class="qty-btn" data-action="minus" data-id="' + id + '" aria-label="one less ' + p.name + '">-</button>' +
              '<span class="qty-n">' + q + "</span>" +
              '<button class="qty-btn" data-action="plus" data-id="' + id + '" aria-label="one more ' + p.name + '">+</button>' +
            "</span> " +
            '<a href="#" class="remove-link" data-action="remove" data-id="' + id + '">remove</a>' +
          "</td>" +
          '<td class="num">$' + line + "</td>" +
        "</tr>";
    }

    if (shown === 0) {
      fullEl.hidden = true;
      emptyEl.hidden = false;
    } else {
      fullEl.hidden = false;
      emptyEl.hidden = true;
      rowsEl.innerHTML = html;
      totalEl.textContent = "$" + total;
    }
    copyMsg.textContent = "";
    showCount(cart);
  }

  rowsEl.addEventListener("click", function (ev) {
    var el = ev.target;
    var action = el.getAttribute("data-action");
    if (!action) return;

    if (el.tagName === "A") ev.preventDefault();
    var id = el.getAttribute("data-id");
    if (!PRODUCTS[id] || !cart[id]) return;

    if (action === "plus") {
      cart[id] = cart[id] + 1;
    } else if (action === "minus") {
      if (cart[id] > 1) cart[id] = cart[id] - 1;
      else delete cart[id];
    } else if (action === "remove") {
      delete cart[id];
    }

    saveCart(cart);
    render();
  });

  function orderText() {
    var lines = ["foidian.drip order:"];
    var total = 0;
    for (var id in PRODUCTS) {
      var q = cart[id];
      if (!q) continue;
      var p = PRODUCTS[id];
      total += p.price * q;
      lines.push("- " + q + " x " + p.name + " ($" + p.price + " each, $" + p.price * q + ")");
    }
    lines.push("total (shipping included): $" + total);
    return lines.join("\n");
  }

  function copyText(text, done) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () { done(true); },
        function () { done(fallbackCopy(text)); }
      );
    } else {
      done(fallbackCopy(text));
    }
  }

  function fallbackCopy(text) {
    var box = document.createElement("textarea");
    box.value = text;
    box.style.position = "fixed";
    box.style.top = "0";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(box);
    return ok;
  }

  document.getElementById("copyOrder").addEventListener("click", function () {
    copyText(orderText(), function (ok) {
      if (ok) {
        copyMsg.style.color = "#1e7a3e";
        copyMsg.textContent = "copied! now paste it into an email to hello@foidian.drip.";
      } else {
        copyMsg.style.color = "#a33a3a";
        copyMsg.textContent = "couldn't copy it automatically, sorry. just type your list into the email.";
      }
    });
  });

  render();
})();
