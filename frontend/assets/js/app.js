(function () {
  const tokenKey = "techstore_token";
  const token = () => localStorage.getItem(tokenKey);
  const money = value => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  }).format(Number(value || 0));
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

  async function api(path, options = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (token()) headers.Authorization = `Bearer ${token()}`;
    const response = await fetch(path, { ...options, headers });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
    return data;
  }

  function shell() {
    const header = document.querySelector("#site-header");
    const footer = document.querySelector("#site-footer");
    if (header) {
      header.innerHTML = `
        <div class="announcement">Free delivery on sample orders over ₹100,000</div>
        <nav class="site-nav">
          <a class="brand" href="/index.html" aria-label="TechStore home">TechStore</a>
          <button class="menu-button" aria-label="Open menu">Menu</button>
          <div class="nav-links" id="nav-links">
            <a href="/products.html?category=iphone">iPhone</a>
            <a href="/products.html?category=mac">Mac</a>
            <a href="/products.html?category=ipad">iPad</a>
            <a href="/products.html?category=watch">Watch</a>
            <a href="/products.html?category=airpods">AirPods</a>
          </div>
          <div class="nav-actions">
            <a href="/account.html" aria-label="Account">Account</a>
            <a href="/cart.html" aria-label="Shopping bag">Bag</a>
          </div>
        </nav>`;
      header.querySelector(".menu-button").addEventListener("click", () =>
        header.querySelector("#nav-links").classList.toggle("open"));
    }
    if (footer) {
      footer.innerHTML = `<div class="footer-inner">
        <div class="footer-grid">
          <div><strong>Shop</strong><a href="/products.html?category=iphone">iPhone</a><a href="/products.html?category=mac">Mac</a><a href="/products.html?category=ipad">iPad</a><a href="/products.html?category=airpods">AirPods</a></div>
          <div><strong>Account</strong><a href="/account.html">My account</a><a href="/orders.html">Order history</a><a href="/cart.html">Shopping bag</a></div>
          <div><strong>Support</strong><a href="/account.html">Customer support</a><a href="/products.html">Product information</a><a href="/checkout.html">Delivery</a></div>
          <div><strong>TechStore</strong><p>Independent sample catalogue. Listed prices are in INR and may differ from live retail pricing.</p></div>
        </div>
        <div class="footer-bottom">&copy; ${new Date().getFullYear()} TechStore. All product names and images belong to Apple Inc.</div>
      </div>`;
    }
  }

  function imageUrl(product) {
    return product.image_url || "/assets/images/fallback.svg";
  }

  function productCard(product) {
    const available = product.available_quantity === undefined || Number(product.available_quantity) > 0;
    return `<article class="product-card">
      <a href="/product.html?slug=${encodeURIComponent(product.slug)}" aria-label="View ${escapeHtml(product.name)}">
        <div class="product-image-wrap">
          <img src="${escapeHtml(imageUrl(product))}" alt="${escapeHtml(product.name)}" loading="lazy"
            onerror="this.onerror=null;this.src='/assets/images/fallback.svg'">
        </div>
        <div class="product-card-content">
          <p>${escapeHtml(product.category || "Apple")}</p>
          <h3>${escapeHtml(product.name)}</h3>
          <div class="price-line"><span class="price">${money(product.base_price)}</span><span class="stock">${available ? "In stock" : "Out of stock"}</span></div>
        </div>
      </a>
      <div class="card-actions">
        <a class="button" href="/product.html?slug=${encodeURIComponent(product.slug)}">View details</a>
        ${available ? `<button class="icon-button quick-add" data-slug="${escapeHtml(product.slug)}" aria-label="Add ${escapeHtml(product.name)} to bag">+</button>` : ""}
      </div>
    </article>`;
  }

  function renderCards(el, products) {
    el.innerHTML = products.length ? products.map(productCard).join("") :
      `<div class="error-state"><h2>No products found</h2><p>Check your filters or confirm the product database is migrated and seeded.</p></div>`;
  }

  async function init() {
    shell();
    const page = location.pathname;
    if (page === "/" || page.endsWith("/index.html")) await loadHome();
    if (page.endsWith("/products.html")) await loadProducts();
    if (page.endsWith("/product.html")) await loadProduct();
    if (page.endsWith("/login.html")) bindLogin();
    if (page.endsWith("/register.html")) bindRegister();
    if (page.endsWith("/cart.html")) await loadCart();
    if (page.endsWith("/checkout.html")) bindCheckout();
    if (page.endsWith("/account.html")) await loadAccount();
    if (page.endsWith("/orders.html")) await loadOrders();
    bindQuickAdd();
  }

  async function loadHome() {
    const categoryGrid = document.querySelector("#category-grid");
    const categoryCards = [
      ["iPhone", "iphone", "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-16-pro-finish-select-202409-6-3inch-deserttitanium"],
      ["Mac", "mac", "https://www.apple.com/v/macbook-air/z/images/meta/macbook_air_mx__ez5y0k5yy7au_og.png?202612130927"],
      ["iPad", "ipad", "https://www.apple.com/v/ipad-pro/aw/images/meta/ipad-pro_overview__bu4cql27diaa_og.png?202612171238"],
      ["Apple Watch", "watch", "https://www.apple.com/assets-www/en_WW/watch/01_og/watch_og_9cde5b638.png"],
      ["AirPods", "airpods", "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MQD83"],
      ["Accessories", "accessories", "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MWYW3"]
    ];
    categoryGrid.innerHTML = categoryCards.map(([name, slug, image]) =>
      `<a class="collection-card" href="/products.html?category=${slug}">
        <img src="${image}" alt="${name}" loading="lazy" onerror="this.onerror=null;this.src='/assets/images/fallback.svg'">
        <div class="collection-card-copy"><h3>${name}</h3><p>Explore the collection</p></div>
      </a>`).join("");
    try {
      const [iphone, all] = await Promise.all([
        api("/api/products?category=iphone"),
        api("/api/products")
      ]);
      renderCards(document.querySelector("#featured-iphone"), iphone.slice(0, 4));
      renderCards(document.querySelector("#latest-products"), all.slice(0, 4));
      renderCards(document.querySelector("#best-sellers"), all.slice(4, 8));
    } catch (error) {
      ["featured-iphone", "latest-products", "best-sellers"].forEach(id =>
        document.querySelector(`#${id}`).innerHTML = `<div class="error-state"><p>${escapeHtml(error.message)}<br>Run PostgreSQL migration and catalogue seed.</p></div>`);
    }
  }

  async function loadProducts() {
    const list = document.querySelector("#product-list");
    const search = document.querySelector("#search");
    const category = document.querySelector("#category");
    const price = document.querySelector("#price");
    const sort = document.querySelector("#sort");
    const summary = document.querySelector("#filter-summary");
    let products = [];
    try {
      const categories = await api("/api/categories");
      category.innerHTML += categories.map(item =>
        `<option value="${escapeHtml(item.slug)}">${escapeHtml(item.name)}</option>`).join("");
    } catch (error) {
      list.innerHTML = `<div class="error-state"><h2>Catalogue unavailable</h2><p>${escapeHtml(error.message)}</p></div>`;
      return;
    }
    const query = new URLSearchParams(location.search);
    if (query.has("category")) category.value = query.get("category");

    async function refresh() {
      const params = new URLSearchParams();
      if (search.value) params.set("search", search.value);
      if (category.value) params.set("category", category.value);
      try {
        products = await api(`/api/products${params.size ? `?${params}` : ""}`);
        if (price.value) {
          products = products.filter(item => {
            const value = Number(item.base_price);
            if (price.value === "100000+") return value >= 100000;
            return value < Number(price.value);
          });
        }
        if (sort.value === "price-asc") products.sort((a, b) => a.base_price - b.base_price);
        if (sort.value === "price-desc") products.sort((a, b) => b.base_price - a.base_price);
        if (sort.value === "name") products.sort((a, b) => a.name.localeCompare(b.name));
        summary.textContent = `${products.length} ${products.length === 1 ? "product" : "products"}`;
        renderCards(list, products);
        bindQuickAdd();
      } catch (error) {
        summary.textContent = "";
        list.innerHTML = `<div class="error-state"><h2>Catalogue unavailable</h2><p>${escapeHtml(error.message)}</p></div>`;
      }
    }
    [search, category, price, sort].forEach(control => {
      control.addEventListener(control === search ? "input" : "change", refresh);
    });
    await refresh();
  }

  async function bindQuickAdd() {
    document.querySelectorAll(".quick-add").forEach(button => {
      button.onclick = async () => {
        if (!token()) return location.assign("/login.html");
        try {
          const product = await api(`/api/products/${encodeURIComponent(button.dataset.slug)}`);
          const variant = product.variants?.[0];
          if (!variant) throw new Error("This product has no available variant");
          await api("/api/cart", { method: "POST", body: JSON.stringify({ variant_id: variant.id, quantity: 1 }) });
          button.textContent = "✓";
          setTimeout(() => { button.textContent = "+"; }, 1200);
        } catch (error) { alert(error.message); }
      };
    });
  }

  async function loadProduct() {
    const el = document.querySelector("#product-detail");
    const slug = new URLSearchParams(location.search).get("slug");
    if (!slug) {
      el.innerHTML = `<div class="error-state"><h1>Product not found</h1></div>`;
      return;
    }
    try {
      const product = await api(`/api/products/${encodeURIComponent(slug)}`);
      document.title = `${product.name} — TechStore`;
      const attributes = product.variants?.[0]?.attributes || {};
      const variantOptions = product.variants || [];
      el.innerHTML = `
        <div class="gallery"><img id="detail-image" src="${escapeHtml(imageUrl(product))}" alt="${escapeHtml(product.name)}"
          onerror="this.onerror=null;this.src='/assets/images/fallback.svg'"></div>
        <div class="detail-copy">
          <p class="eyebrow">${escapeHtml(product.category || "Apple")}</p>
          <h1>${escapeHtml(product.name)}</h1>
          <p class="detail-price" id="detail-price">${money(product.variants?.[0]?.price || product.base_price)}</p>
          <p class="detail-description">${escapeHtml(product.description || product.short_description || "")}</p>
          <div class="option-group"><span>Configuration</span><div class="option-list" id="variant-options">
            ${variantOptions.map((variant, index) =>
              `<button class="option-button ${index === 0 ? "active" : ""}" data-variant="${variant.id}" data-price="${variant.price}">
                ${escapeHtml(variant.name)}
              </button>`).join("")}
          </div></div>
          ${attributes.colour ? `<div class="option-group"><span>Colour</span><div class="option-list"><button class="option-button active">${escapeHtml(attributes.colour)}</button></div></div>` : ""}
          <div class="option-group"><span>Quantity</span><div class="quantity"><button id="decrease" type="button" aria-label="Decrease quantity">−</button><output id="quantity">1</output><button id="increase" type="button" aria-label="Increase quantity">+</button></div></div>
          <button class="button" id="add-cart" type="button">Add to bag</button>
          <p id="product-message" class="form-message" aria-live="polite"></p>
          <div class="spec-grid">
            <div><strong>Model</strong><span>${escapeHtml(product.model || product.slug)}</span></div>
            <div><strong>Availability</strong><span>${variantOptions.length ? "In stock" : "Out of stock"}</span></div>
            ${Object.entries(product.specifications || {}).slice(0, 6).map(([key, value]) =>
              `<div><strong>${escapeHtml(key)}</strong><span>${escapeHtml(value)}</span></div>`).join("")}
          </div>
        </div>`;

      let selectedVariant = variantOptions[0]?.id;
      el.querySelectorAll("[data-variant]").forEach(button => button.addEventListener("click", () => {
        el.querySelectorAll("[data-variant]").forEach(item => item.classList.remove("active"));
        button.classList.add("active");
        selectedVariant = button.dataset.variant;
        el.querySelector("#detail-price").textContent = money(button.dataset.price);
      }));
      let quantity = 1;
      el.querySelector("#decrease").addEventListener("click", () => { quantity = Math.max(1, quantity - 1); el.querySelector("#quantity").value = quantity; el.querySelector("#quantity").textContent = quantity; });
      el.querySelector("#increase").addEventListener("click", () => { quantity += 1; el.querySelector("#quantity").value = quantity; el.querySelector("#quantity").textContent = quantity; });
      el.querySelector("#add-cart").addEventListener("click", async () => {
        if (!token()) return location.assign("/login.html");
        if (!selectedVariant) return;
        try {
          await api("/api/cart", { method: "POST", body: JSON.stringify({ variant_id: selectedVariant, quantity }) });
          el.querySelector("#product-message").textContent = "Added to bag.";
        } catch (error) { el.querySelector("#product-message").textContent = error.message; }
      });

      const related = await api(`/api/products?category=${encodeURIComponent(product.category_slug || "")}`).catch(() => []);
      const relatedEl = document.querySelector("#related-products");
      if (relatedEl) renderCards(relatedEl, related.filter(item => item.slug !== product.slug).slice(0, 4));
    } catch (error) {
      el.innerHTML = `<div class="error-state"><h1>Product unavailable</h1><p>${escapeHtml(error.message)}</p></div>`;
    }
  }

  function bindLogin() {
    document.querySelector("#login-form")?.addEventListener("submit", async event => {
      event.preventDefault();
      const body = Object.fromEntries(new FormData(event.currentTarget));
      try {
        const data = await api("/api/auth/login", { method: "POST", body: JSON.stringify(body) });
        localStorage.setItem(tokenKey, data.token);
        location.assign(data.user.role === "admin" ? "/admin/index.html" : "/account.html");
      } catch (error) { document.querySelector("#form-message").textContent = error.message; }
    });
  }

  function bindRegister() {
    document.querySelector("#register-form")?.addEventListener("submit", async event => {
      event.preventDefault();
      const body = Object.fromEntries(new FormData(event.currentTarget));
      try {
        const data = await api("/api/auth/register", { method: "POST", body: JSON.stringify(body) });
        localStorage.setItem(tokenKey, data.token);
        location.assign("/account.html");
      } catch (error) { document.querySelector("#form-message").textContent = error.message; }
    });
  }

  async function loadCart() {
    if (!token()) {
      document.querySelector("#cart-content").innerHTML = `<div class="card"><h1>Your bag</h1><p>Please <a class="text-link" href="/login.html">sign in</a> to view your bag.</p></div>`;
      return;
    }
    try {
      const cart = await api("/api/cart");
      const content = document.querySelector("#cart-content");
      if (!cart.items.length) {
        content.innerHTML = `<div class="card"><h1>Your bag is empty.</h1><a class="button" href="/products.html">Continue shopping</a></div>`;
        return;
      }
      content.innerHTML = `<div class="checkout-layout"><div class="card">${cart.items.map(item =>
        `<div class="cart-row" data-item="${item.id}">
          <img src="${escapeHtml(item.image_url || "/assets/images/fallback.svg")}" alt="${escapeHtml(item.product_name)}" onerror="this.onerror=null;this.src='/assets/images/fallback.svg'">
          <div><h3>${escapeHtml(item.product_name)}</h3><p>${escapeHtml(item.variant_name)}</p>
            <div class="quantity"><button class="cart-decrease" aria-label="Decrease quantity">−</button><output>${item.quantity}</output><button class="cart-increase" aria-label="Increase quantity">+</button></div>
          </div><div class="cart-total"><strong>${money(item.line_total)}</strong><br><button class="text-link cart-remove" style="border:0;background:none;padding:8px 0">Remove</button></div>
        </div>`).join("")}</div>
        <aside class="card"><h2>Summary</h2><p><strong>Subtotal: ${money(cart.subtotal)}</strong></p><a class="button" href="/checkout.html">Checkout</a></aside></div>`;
      content.querySelectorAll(".cart-remove").forEach(button => button.addEventListener("click", async () => {
        const row = button.closest(".cart-row");
        await api(`/api/cart/${row.dataset.item}`, { method: "DELETE" });
        await loadCart();
      }));
      content.querySelectorAll(".cart-row").forEach(row => {
        const output = row.querySelector("output");
        const decrease = row.querySelector(".cart-decrease");
        const increase = row.querySelector(".cart-increase");
        const updateQuantity = async quantity => {
          await api(`/api/cart/${row.dataset.item}`, { method: "PATCH", body: JSON.stringify({ quantity }) });
          await loadCart();
        };
        decrease.addEventListener("click", () => updateQuantity(Math.max(1, Number(output.textContent) - 1)));
        increase.addEventListener("click", () => updateQuantity(Number(output.textContent) + 1));
      });
    } catch (error) {
      document.querySelector("#cart-content").innerHTML = `<div class="error-state"><p>${escapeHtml(error.message)}</p></div>`;
    }
  }

  function bindCheckout() {
    if (!token()) return location.assign("/login.html");
    api("/api/cart").then(cart => {
      const shipping = cart.subtotal >= 100000 ? 0 : 500;
      document.querySelector("#checkout-summary").innerHTML =
        `<h2>Summary</h2><p>Subtotal: ${money(cart.subtotal)}</p><p>Delivery: ${shipping ? money(shipping) : "Free"}</p>`;
    }).catch(() => {});
    document.querySelector("#checkout-form")?.addEventListener("submit", async event => {
      event.preventDefault();
      const address = Object.fromEntries(new FormData(event.currentTarget));
      address.country = "India";
      try {
        const created = await api("/api/users/me/addresses", { method: "POST", body: JSON.stringify(address) });
        const order = await api("/api/orders", { method: "POST", body: JSON.stringify({ address_id: created.id }) });
        location.assign(`/confirmation.html?order=${encodeURIComponent(order.order_number)}`);
      } catch (error) { document.querySelector("#checkout-message").textContent = error.message; }
    });
  }

  async function loadAccount() {
    if (!token()) return location.assign("/login.html");
    try {
      const [user, addresses] = await Promise.all([api("/api/users/me"), api("/api/users/me/addresses")]);
      document.querySelector("#account-profile").innerHTML =
        `<h2>${escapeHtml(user.first_name)} ${escapeHtml(user.last_name)}</h2><p>${escapeHtml(user.email)}</p>`;
      document.querySelector("#account-addresses").innerHTML = addresses.length ?
        addresses.map(address => `<div class="card"><strong>${escapeHtml(address.label)}</strong><p>${escapeHtml(address.recipient_name)}<br>${escapeHtml(address.line1)}<br>${escapeHtml(address.city)}, ${escapeHtml(address.state)} ${escapeHtml(address.postal_code)}</p></div>`).join("") :
        "<p>No saved addresses.</p>";
    } catch (error) { document.querySelector("#account-profile").textContent = error.message; }
  }

  async function loadOrders() {
    if (!token()) return location.assign("/login.html");
    try {
      const orders = await api("/api/orders");
      document.querySelector("#order-history").innerHTML = orders.length ?
        orders.map(order => `<article class="order-card"><div class="order-card-top"><strong>${escapeHtml(order.order_number)}</strong><span class="status">${escapeHtml(order.status)}</span></div><p>${money(order.total)} · ${new Date(order.created_at).toLocaleDateString("en-IN")}</p></article>`).join("") :
        `<div class="error-state"><h2>No orders yet.</h2><a class="button" href="/products.html">Start shopping</a></div>`;
    } catch (error) { document.querySelector("#order-history").textContent = error.message; }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
