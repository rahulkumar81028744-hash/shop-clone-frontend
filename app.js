const API_BASE = "https://clone-1-pooe.onrender.com";

const PRODUCT_IMAGES = {
  1: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600",
  2: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600",
  3: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600",
  4: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600",
  5: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"
};

const FALLBACK_PRODUCTS = [
  { id: 1, title: "Wireless Earbuds", category: "Electronics", price: 1299, rating: 4.3 },
  { id: 2, title: "Cotton Oversized Tee", category: "Fashion", price: 599, rating: 4.1 },
  { id: 3, title: "Stainless Steel Bottle", category: "Home", price: 449, rating: 4.5 },
  { id: 4, title: "USB-C Fast Charger", category: "Electronics", price: 799, rating: 4.2 },
  { id: 5, title: "Smart Watch", category: "Electronics", price: 1999, rating: 4.4 }
];

let products = [];
let activeCategory = "All";
let searchQuery = "";
let cart = [];
try {
  cart = JSON.parse(localStorage.getItem("shop_cart") || "[]");
} catch (e) {
  cart = [];
}

const productGrid = document.getElementById("productGrid");
const categoryBar = document.getElementById("categoryBar");
const searchInput = document.getElementById("searchInput");
const statusMsg = document.getElementById("statusMsg");
const cartDrawer = document.getElementById("cartDrawer");
const cartItemsEl = document.getElementById("cartItems");
const cartCountEl = document.getElementById("cartCount");
const cartTotalEl = document.getElementById("cartTotal");
const orderMsg = document.getElementById("orderMsg");

function saveCart() {
  try {
    localStorage.setItem("shop_cart", JSON.stringify(cart));
  } catch (e) {}
  renderCart();
}

function addToCart(productId) {
  const prod = products.find((p) => p.id === productId);
  if (!prod) return;
  const existing = cart.find((item) => item.id === productId);
  if (existing) existing.qty += 1;
  else cart.push({ id: prod.id, title: prod.title, price: prod.price, qty: 1 });
  saveCart();
}

function changeQty(productId, delta) {
  const item = cart.find((i) => i.id === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter((i) => i.id !== productId);
  saveCart();
}

function renderCategories() {
  const cats = ["All", ...new Set(products.map((p) => p.category))];
  categoryBar.innerHTML = "";
  cats.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `cat-btn ${cat === activeCategory ? "active" : ""}`;
    btn.textContent = cat;
    btn.onclick = () => {
      activeCategory = cat;
      renderCategories();
      renderProducts();
    };
    categoryBar.appendChild(btn);
  });
}

function renderProducts() {
  const filtered = products.filter((p) => {
    const matchCat = activeCategory === "All" || p.category === activeCategory;
    const matchText = p.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchText;
  });

  if (!filtered.length) {
    productGrid.innerHTML = "<p>No matching products.</p>";
    return;
  }

  productGrid.innerHTML = filtered
    .map(
      (p) => `
      <article class="card">
        <img class="prod-img" src="${PRODUCT_IMAGES[p.id] || "https://via.placeholder.com/300"}" alt="${p.title}" />
        <div>
          <div class="meta">${p.category} • ★ ${p.rating}</div>
          <h3 class="title">${p.title}</h3>
        </div>
        <div>
          <div class="price">₹${p.price}</div>
          <button type="button" onclick="addToCart(${p.id})">Add to Cart</button>
        </div>
      </article>
    `
    )
    .join("");
}

function renderCart() {
  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  cartCountEl.textContent = totalQty;
  cartTotalEl.textContent = totalPrice;

  if (!cart.length) {
    cartItemsEl.innerHTML = "<p>Cart is empty.</p>";
    return;
  }

  cartItemsEl.innerHTML = cart
    .map(
      (item) => `
      <div class="cart-row">
        <div>
          <strong>${item.title}</strong><br />
          <small>₹${item.price} × ${item.qty}</small>
        </div>
        <div>
          <button type="button" onclick="changeQty(${item.id}, -1)">-</button>
          <button type="button" onclick="changeQty(${item.id}, 1)">+</button>
        </div>
      </div>
    `
    )
    .join("");
}

async function loadProducts() {
  statusMsg.textContent = "Loading products...";
  try {
    const res = await fetch(`${API_BASE}/api/products`);
    if (!res.ok) throw new Error("API error");
    products = await res.json();
    statusMsg.textContent = "Connected to backend API.";
  } catch (e) {
    products = FALLBACK_PRODUCTS;
    statusMsg.textContent = "Offline/Demo mode (local fallback data).";
  }
  renderCategories();
  renderProducts();
}

document.getElementById("openCartBtn").onclick = () => cartDrawer.classList.remove("hidden");
document.getElementById("closeCartBtn").onclick = () => cartDrawer.classList.add("hidden");
searchInput.oninput = (e) => {
  searchQuery = e.target.value.trim();
  renderProducts();
};

document.getElementById("checkoutForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!cart.length) {
    orderMsg.textContent = "Cart khali hai.";
    return;
  }
  const payload = {
    customer_name: document.getElementById("custName").value.trim(),
    phone: document.getElementById("custPhone").value.trim(),
    address: document.getElementById("custAddress").value.trim(),
    items: cart,
    total: cart.reduce((sum, i) => sum + i.price * i.qty, 0)
  };

  try {
    const res = await fetch(`${API_BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Order failed");
    orderMsg.textContent = `Order placed! ID: #${data.order_id}`;
  } catch (e) {
    orderMsg.textContent = "Demo order saved locally (backend off).";
  }

  cart = [];
  saveCart();
  e.target.reset();
};

loadProducts();
renderCart();
