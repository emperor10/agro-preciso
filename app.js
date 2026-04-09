// ============================================================
// LESSON: Variables — storing data temporarily
// ============================================================
// We need to remember which page the user is currently on.
// We use a variable (let) for things that change.
let currentPage = "dashboard";

// ============================================================
// FUNCTION: Show today's date
// ============================================================
// A function is a reusable block of code. We write it once,
// call it anywhere. Think of it like a named recipe.
function showDate() {
  const dateEl = document.getElementById("current-date");

  // new Date() gives us the current date and time
  const today = new Date();

  // .toLocaleDateString formats it nicely for the user
  dateEl.textContent = today.toLocaleDateString("en-NG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// ============================================================
// FUNCTION: Read the logged-in user from localStorage
// and display their name + initials in the sidebar footer
// ============================================================
function loadUserInfo() {
  var userStr = localStorage.getItem("ap_user");
  if (!userStr) return;

  // JSON.parse converts the saved text back into an object
  var user = JSON.parse(userStr);

  // Update the name text in the sidebar
  var nameEl = document.querySelector(".user-name");
  if (nameEl) nameEl.textContent = user.username;

  // Update the avatar initials — take first 2 letters of username
  var avatarEl = document.querySelector(".user-avatar");
  if (avatarEl) {
    avatarEl.textContent = user.username.substring(0, 2).toUpperCase();
  }
}

// ============================================================
// FUNCTION: Navigation — switch between pages
// ============================================================
function setupNavigation() {
  // querySelectorAll finds ALL elements matching a CSS selector
  // It returns a NodeList (like an array of HTML elements)
  const navItems = document.querySelectorAll(".nav-item");

  // forEach loops through each nav link
  navItems.forEach(function (item) {
    // addEventListener listens for a user action (here: a click)
    item.addEventListener("click", function (event) {
      // Prevent the browser from jumping to the top (default <a> behaviour)
      event.preventDefault();

      // Read which page this link targets (we stored it in data-page="...")
      const targetPage = item.getAttribute("data-page");

      // Call our navigateTo function with that page name
      navigateTo(targetPage);
    });
  });
}

// ============================================================
// FUNCTION: Actually switch to a page
// ============================================================
function navigateTo(pageName) {
  // 1. Remove "active" class from ALL nav items
  document.querySelectorAll(".nav-item").forEach(function (item) {
    item.classList.remove("active");
  });

  // 2. Add "active" class to the nav item we just clicked
  const activeLink = document.querySelector('[data-page="' + pageName + '"]');
  if (activeLink) {
    activeLink.classList.add("active");
  }

  // 3. Hide ALL page sections
  document.querySelectorAll(".page").forEach(function (page) {
    page.classList.remove("active");
  });

  // 4. Show only the target page section
  const targetSection = document.getElementById("page-" + pageName);
  if (targetSection) {
    targetSection.classList.add("active");
  }

  // Map page keys to proper display names
  const pageTitles = {
    dashboard: "Dashboard",
    products: "Products",
    sales: "Sales / Cart",
    analytics: "Analytics",
    receipts: "Receipts",
    suppliers: "Suppliers",
    users: "Users",
  };

  const titleEl = document.getElementById("page-title");
  titleEl.textContent = pageTitles[pageName] || pageName;

  // Load page-specific data when navigating
  if (pageName === "products") renderProducts();
  if (pageName === "sales") {
    renderSalesProducts();
    renderCart();
    var receiptBox = document.getElementById("receipt-box");
    if (receiptBox) receiptBox.classList.add("hidden");
  }
  if (pageName === "analytics") loadAnalytics();
  if (pageName === "receipts") loadReceipts();
  if (pageName === "suppliers") renderSuppliers();
  if (pageName === "users") renderUsers();
}

// ============================================================
// FUNCTION: Logout
// ============================================================
function setupLogout() {
  var logoutBtn = document.getElementById("logout-btn");
  if (!logoutBtn) return;

  logoutBtn.addEventListener("click", function () {
    var confirmed = confirm("Are you sure you want to logout?");
    if (confirmed) {
      // Remove the login session from localStorage
      localStorage.removeItem("ap_logged_in");
      localStorage.removeItem("ap_user");

      // Send user back to login page
      window.location.href = "/agro-preciso/login.html";
    }
  });
}

// ============================================================
// FUNCTION: Load dashboard KPI data
// ============================================================
// LESSON: localStorage
// localStorage lets us save data in the browser permanently.
// It stores everything as text (strings), so we use:
//   JSON.stringify() to SAVE an object as text
//   JSON.parse()     to LOAD text back as an object
function loadDashboard() {
  // Get products array from localStorage (or empty array if nothing saved yet)
  const products = JSON.parse(localStorage.getItem("ap_products")) || [];

  // Get sales array from localStorage
  const sales = JSON.parse(localStorage.getItem("ap_sales")) || [];

  // --- KPI: Total products ---
  document.getElementById("kpi-total").textContent = products.length;

  // --- KPI: Low stock (items with quantity <= 5) ---
  // .filter() returns a new array with only items that pass a test
  const lowStock = products.filter(function (p) {
    return p.quantity <= 5;
  });
  document.getElementById("kpi-low").textContent = lowStock.length;

  // --- KPI: Today's sales ---
  const todayStr = new Date().toDateString();
  const todaySales = sales.filter(function (s) {
    return new Date(s.date).toDateString() === todayStr;
  });
  // .reduce() adds up all the totals in the array
  const todayTotal = todaySales.reduce(function (sum, s) {
    return sum + s.total;
  }, 0);
  document.getElementById("kpi-sales").textContent =
    "₦" + todayTotal.toLocaleString();

  // --- KPI: Monthly revenue ---
  const now = new Date();
  const monthlySales = sales.filter(function (s) {
    const d = new Date(s.date);
    return (
      d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    );
  });
  const monthlyTotal = monthlySales.reduce(function (sum, s) {
    return sum + s.total;
  }, 0);
  document.getElementById("kpi-revenue").textContent =
    "₦" + monthlyTotal.toLocaleString();

  // --- Best selling products widget ---
  const bestSellersEl = document.getElementById("best-sellers");
  if (bestSellersEl) {
    if (sales.length === 0) {
      bestSellersEl.innerHTML =
        '<p style="color:var(--text-muted);font-size:13px;">No sales yet.</p>';
    } else {
      // Tally up quantities sold per product name
      const tally = {};
      sales.forEach(function (sale) {
        sale.items.forEach(function (item) {
          tally[item.name] = (tally[item.name] || 0) + item.quantity;
        });
      });

      // Sort and take top 5
      const top = Object.keys(tally)
        .map(function (name) {
          return { name: name, qty: tally[name] };
        })
        .sort(function (a, b) {
          return b.qty - a.qty;
        })
        .slice(0, 5);

      const colors = ["#1D9E75", "#378ADD", "#EF9F27", "#D85A30", "#7F77DD"];
      bestSellersEl.innerHTML = top
        .map(function (item, i) {
          return (
            '<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border);">' +
            '<div style="width:8px;height:8px;border-radius:50%;background:' +
            colors[i] +
            ';flex-shrink:0;"></div>' +
            '<span style="flex:1;font-size:13px;">' +
            item.name +
            "</span>" +
            '<span style="font-size:12px;color:var(--text-muted);">' +
            item.qty +
            " sold</span>" +
            "</div>"
          );
        })
        .join("");
    }
  }

  // --- Stock levels widget ---
  const stockLevelsEl = document.getElementById("stock-levels");
  if (stockLevelsEl) {
    if (products.length === 0) {
      stockLevelsEl.innerHTML =
        '<p style="color:var(--text-muted);font-size:13px;">No products yet.</p>';
    } else {
      // Show top 5 products by stock level
      const top5 = products.slice(0, 5);
      const maxQty =
        Math.max.apply(
          null,
          top5.map(function (p) {
            return p.quantity;
          }),
        ) || 1;
      const colors = ["#1D9E75", "#378ADD", "#EF9F27", "#D85A30", "#7F77DD"];

      stockLevelsEl.innerHTML = top5
        .map(function (p, i) {
          const pct = Math.round((p.quantity / maxQty) * 100);
          // Pick bar color based on stock level
          const barColor =
            p.quantity === 0
              ? "#E24B4A"
              : p.quantity <= 5
                ? "#EF9F27"
                : colors[i % colors.length];
          return (
            '<div style="margin-bottom:10px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">' +
            '<span style="color:var(--text-primary);">' +
            p.name +
            "</span>" +
            '<span style="color:var(--text-muted);">' +
            p.quantity +
            " left</span>" +
            "</div>" +
            '<div style="height:6px;background:var(--bg-page);border-radius:3px;overflow:hidden;">' +
            '<div style="height:100%;width:' +
            pct +
            "%;background:" +
            barColor +
            ';border-radius:3px;transition:width 0.3s;"></div>' +
            "</div>" +
            "</div>"
          );
        })
        .join("");
    }
  }
}

// ============================================================
// PRODUCTS — All product logic lives here
// ============================================================

// ============================================================
// LESSON: The "database key"
// We save/load everything from localStorage using a key name.
// Think of it like a folder name — always use the same one.
// ============================================================
const PRODUCTS_KEY = "ap_products";

// ============================================================
// FUNCTION: Load all products from localStorage and return them
// ============================================================
function getProducts() {
  // localStorage.getItem returns null if nothing saved yet
  // JSON.parse converts the saved text back into an array
  // The "|| []" means "if null, use an empty array instead"
  return JSON.parse(localStorage.getItem(PRODUCTS_KEY)) || [];
}

// ============================================================
// FUNCTION: Save the products array back to localStorage
// ============================================================
function saveProducts(products) {
  // JSON.stringify converts the array into text for storage
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

// ============================================================
// FUNCTION: Decide stock status from quantity number
// ============================================================
function getStockStatus(qty) {
  if (qty === 0) return { label: "Out of stock", cls: "badge-out" };
  if (qty <= 5) return { label: "Low stock", cls: "badge-low" };
  return { label: "In stock", cls: "badge-in" };
}

// ============================================================
// FUNCTION: Render (draw) the product table on screen
// Accepts an optional array — used for search filtering
// ============================================================
function renderProducts(list) {
  // If no list passed in, load everything from storage
  if (!list) list = getProducts();

  const tbody = document.getElementById("product-table-body");

  // If no products exist, show a helpful empty message
  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center; padding:30px; color:#6b6b6b;">
          No products yet. Click "+ Add product" to get started.
        </td>
      </tr>`;
    return;
  }

  // ============================================================
  // LESSON: Template literals (backtick strings)
  // Instead of joining strings with +, we use backticks ` `
  // and ${variable} to insert values directly into HTML text.
  // ============================================================

  // .map() transforms each product object into an HTML string
  // .join('') glues all those strings together into one block
  tbody.innerHTML = list
    .map(function (product) {
      const status = getStockStatus(product.quantity);
      return `
      <tr>
        <td>${product.name}</td>
        <td>${product.category}</td>
        <td>₦${Number(product.price).toLocaleString()}</td>
        <td>${product.quantity}</td>
        <td><span class="badge ${status.cls}">${status.label}</span></td>
        <td>
          <button class="btn-edit"   onclick="openEditModal('${product.id}')">Edit</button>
          <button class="btn-delete" onclick="deleteProduct('${product.id}')">Delete</button>
        </td>
      </tr>`;
    })
    .join("");
}

// ============================================================
// FUNCTION: Open the modal for ADDING a new product
// ============================================================
function openAddModal() {
  // Reset all form fields to empty
  document.getElementById("modal-title").textContent = "Add new product";
  document.getElementById("edit-product-id").value = "";
  document.getElementById("input-name").value = "";
  document.getElementById("input-category").value = "";
  document.getElementById("input-price").value = "";
  document.getElementById("input-qty").value = "";

  // Show the modal by removing the 'hidden' class
  document.getElementById("product-modal").classList.remove("hidden");
}

// ============================================================
// FUNCTION: Open the modal pre-filled for EDITING a product
// ============================================================
function openEditModal(id) {
  const products = getProducts();

  // .find() searches the array for the one product whose id matches
  const product = products.find(function (p) {
    return p.id === id;
  });
  if (!product) return;

  // Fill the form with the existing product's data
  document.getElementById("modal-title").textContent = "Edit product";
  document.getElementById("edit-product-id").value = product.id;
  document.getElementById("input-name").value = product.name;
  document.getElementById("input-category").value = product.category;
  document.getElementById("input-price").value = product.price;
  document.getElementById("input-qty").value = product.quantity;

  document.getElementById("product-modal").classList.remove("hidden");
}

// ============================================================
// FUNCTION: Close the modal
// ============================================================
function closeModal() {
  document.getElementById("product-modal").classList.add("hidden");
}

// ============================================================
// FUNCTION: Save product (handles both ADD and EDIT)
// ============================================================
function saveProduct() {
  // Read values from the form inputs
  const id = document.getElementById("edit-product-id").value;
  const name = document.getElementById("input-name").value.trim();
  const category = document.getElementById("input-category").value.trim();
  const price = parseFloat(document.getElementById("input-price").value);
  const quantity = parseInt(document.getElementById("input-qty").value);

  // ============================================================
  // LESSON: Validation — never trust user input!
  // Always check that required fields are filled before saving.
  // ============================================================
  if (!name || !category || isNaN(price) || isNaN(quantity)) {
    alert("Please fill in all fields correctly.");
    return; // stop the function here
  }

  const products = getProducts();

  if (id) {
    // --- EDIT MODE: find the product and update it ---
    const index = products.findIndex(function (p) {
      return p.id === id;
    });
    if (index !== -1) {
      products[index].name = name;
      products[index].category = category;
      products[index].price = price;
      products[index].quantity = quantity;
    }
  } else {
    // --- ADD MODE: create a brand new product object ---
    // ============================================================
    // LESSON: Objects
    // An object groups related data using key: value pairs.
    // Date.now() gives a unique number we use as an ID.
    // ============================================================
    const newProduct = {
      id: "p_" + Date.now(),
      name: name,
      category: category,
      price: price,
      quantity: quantity,
    };
    products.push(newProduct); // add to end of array
  }

  // Save updated array back to localStorage
  saveProducts(products);

  // Re-draw the table with the new data
  renderProducts();

  // Also refresh the dashboard KPI numbers
  loadDashboard();

  // Close the modal
  closeModal();

  updateNotifications();
}

// ============================================================
// FUNCTION: Delete a product by its ID
// ============================================================
function deleteProduct(id) {
  // Confirm before deleting — good UX practice
  const confirmed = confirm("Delete this product? This cannot be undone.");
  if (!confirmed) return;

  const products = getProducts();

  // .filter() keeps only products whose id does NOT match
  // This effectively removes the one we want to delete
  const updated = products.filter(function (p) {
    return p.id !== id;
  });

  saveProducts(updated);
  renderProducts();
  loadDashboard();
  updateNotifications();
}

// ============================================================
// FUNCTION: Search/filter products as user types
// ============================================================
function setupProductSearch() {
  const searchInput = document.getElementById("product-search");
  if (!searchInput) return;

  searchInput.addEventListener("input", function () {
    // .toLowerCase() makes search case-insensitive
    const query = searchInput.value.toLowerCase();
    const all = getProducts();

    // Keep only products where name OR category contains the query
    const filtered = all.filter(function (p) {
      return (
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    });

    renderProducts(filtered);
  });
}

// ============================================================
// PHASE 5 — SALES CART & RECEIPT
// ============================================================

// ============================================================
// LESSON: The cart is an ARRAY living in memory (not localStorage).
// It resets when you refresh — that's fine for a sales session.
// Each item in the array is an object like:
// { id, name, price, quantity, subtotal }
// ============================================================
let cart = [];
let currentReprintSale = null; // ADD THIS LINE

const SALES_KEY = "ap_sales"; // localStorage key for sale history

// ============================================================
// FUNCTION: Render product cards in the left picker panel
// ============================================================
function renderSalesProducts(list) {
  if (!list) list = getProducts();
  const grid = document.getElementById("sales-product-grid");
  if (!grid) return;

  if (list.length === 0) {
    grid.innerHTML =
      '<p class="empty-msg" style="padding:20px;">No products found. Add products in the Products page first.</p>';
    return;
  }

  grid.innerHTML = list
    .map(function (p) {
      const outOfStock = p.quantity === 0;
      return `
      <div class="product-pick-card ${outOfStock ? "out-of-stock" : ""}"
           onclick="${outOfStock ? "" : "addToCart('" + p.id + "')"}">
        <div class="pick-name">${p.name}</div>
        <div class="pick-cat">${p.category}</div>
        <div class="pick-footer">
          <span class="pick-price">₦${Number(p.price).toLocaleString()}</span>
          <span class="pick-qty">${p.quantity} left</span>
        </div>
      </div>`;
    })
    .join("");
}

// ============================================================
// FUNCTION: Add a product to the cart (or increase qty if exists)
// ============================================================
function addToCart(productId) {
  const products = getProducts();
  const product = products.find(function (p) {
    return p.id === productId;
  });
  if (!product) return;

  // Check if this product is already in the cart
  const existing = cart.find(function (item) {
    return item.id === productId;
  });

  if (existing) {
    // Already in cart — just increase quantity
    // But don't exceed actual stock
    if (existing.quantity >= product.quantity) {
      alert("Not enough stock!");
      return;
    }
    existing.quantity++;
    existing.subtotal = existing.quantity * existing.price;
  } else {
    // New item — push a fresh object into the cart array
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      quantity: 1,
      subtotal: product.price,
    });
  }

  renderCart();
}

// ============================================================
// FUNCTION: Change quantity inside the cart (+1 or -1)
// ============================================================
function changeQty(productId, delta) {
  // delta is +1 or -1
  const products = getProducts();
  const product = products.find(function (p) {
    return p.id === productId;
  });
  const item = cart.find(function (c) {
    return c.id === productId;
  });
  if (!item) return;

  const newQty = item.quantity + delta;

  if (newQty <= 0) {
    // Remove item from cart if qty drops to 0
    removeFromCart(productId);
    return;
  }

  if (product && newQty > product.quantity) {
    alert("Not enough stock!");
    return;
  }

  item.quantity = newQty;
  item.subtotal = newQty * item.price;
  renderCart();
}

// ============================================================
// FUNCTION: Remove one item from the cart entirely
// ============================================================
function removeFromCart(productId) {
  // .filter() keeps everything EXCEPT the removed item
  cart = cart.filter(function (item) {
    return item.id !== productId;
  });
  renderCart();
}

// ============================================================
// FUNCTION: Render the cart panel on screen
// ============================================================
function renderCart() {
  const cartEl = document.getElementById("cart-items");
  const countEl = document.getElementById("cart-count");
  const totalEl = document.getElementById("cart-total");
  if (!cartEl) return;

  if (cart.length === 0) {
    cartEl.innerHTML =
      '<p class="empty-msg">No items yet. Click a product to add it.</p>';
    countEl.textContent = "0";
    totalEl.textContent = "₦0";
    return;
  }

  // Build each cart row
  cartEl.innerHTML = cart
    .map(function (item) {
      return `
      <div class="cart-item-row">
        <span class="cart-item-name">${item.name}</span>
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty('${item.id}', -1)">−</button>
          <span class="qty-display">${item.quantity}</span>
          <button class="qty-btn" onclick="changeQty('${item.id}', +1)">+</button>
        </div>
        <span class="cart-item-subtotal">₦${item.subtotal.toLocaleString()}</span>
        <button class="cart-remove-btn" onclick="removeFromCart('${item.id}')">×</button>
      </div>`;
    })
    .join("");

  // Update totals
  const totalItems = cart.reduce(function (sum, i) {
    return sum + i.quantity;
  }, 0);
  const totalAmount = cart.reduce(function (sum, i) {
    return sum + i.subtotal;
  }, 0);

  countEl.textContent = totalItems;
  totalEl.textContent = "₦" + totalAmount.toLocaleString();
}

// ============================================================
// FUNCTION: Checkout — save sale, deduct stock, show receipt
// ============================================================
function checkout() {
  if (cart.length === 0) {
    alert("Your cart is empty!");
    return;
  }

  const total = cart.reduce(function (sum, i) {
    return sum + i.subtotal;
  }, 0);

  // --- 1. Deduct sold quantities from product stock ---
  const products = getProducts();
  cart.forEach(function (item) {
    const product = products.find(function (p) {
      return p.id === item.id;
    });
    if (product) {
      product.quantity -= item.quantity;
      // Never go below 0
      if (product.quantity < 0) product.quantity = 0;
    }
  });
  saveProducts(products);

  // --- 2. Save this sale to the sales history ---
  const sales = JSON.parse(localStorage.getItem(SALES_KEY)) || [];
  const receiptNumber = "APL-" + String(sales.length + 1).padStart(5, "0");

  const newSale = {
    id: "s_" + Date.now(),
    receipt: receiptNumber,
    date: new Date().toISOString(),
    items: cart.slice(), // .slice() copies the array
    total: total,
  };

  sales.push(newSale);
  localStorage.setItem(SALES_KEY, JSON.stringify(sales));

  // --- 3. Show the receipt ---
  showReceipt(newSale);

  // --- 4. Refresh dashboard KPIs ---
  loadDashboard();

  // --- 5. Refresh product picker (stock numbers updated) ---
  renderSalesProducts();
}

// ============================================================
// FUNCTION: Build and display the receipt
// ============================================================
function showReceipt(sale) {
  const receiptBox = document.getElementById("receipt-box");
  const receiptContent = document.getElementById("receipt-content");

  // Format the date nicely
  const dateStr = new Date(sale.date).toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  // Build the receipt lines from the sale items
  const itemLines = sale.items
    .map(function (item) {
      // Pad text left and right to align columns — like a real receipt
      const label = item.name + " x" + item.quantity;
      const amount = "₦" + item.subtotal.toLocaleString();
      return `<div class="receipt-line"><span>${label}</span><span>${amount}</span></div>`;
    })
    .join("");

  // Build the full receipt HTML
  receiptContent.innerHTML = `
    <div class="receipt-center" style="font-weight:700;font-size:14px;">AGRO PRECISO LTD</div>
    <div class="receipt-center">Farm Equipment &amp; Tools</div>
    <div class="receipt-center" style="font-size:11px;color:#888;">Lagos, Nigeria</div>
    <hr class="receipt-divider"/>
    <div class="receipt-line"><span>Receipt #</span><span>${sale.receipt}</span></div>
    <div class="receipt-line"><span>Date</span><span>${dateStr}</span></div>
    <hr class="receipt-divider"/>
    ${itemLines}
    <hr class="receipt-divider"/>
    <div class="receipt-total-line"><span>TOTAL</span><span>₦${sale.total.toLocaleString()}</span></div>
    <hr class="receipt-divider"/>
    <div class="receipt-center" style="font-size:11px;color:#888;margin-top:4px;">Thank you for your business!</div>
  `;

  // Show the receipt box
  receiptBox.classList.remove("hidden");

  // Scroll down so the receipt is visible
  receiptBox.scrollIntoView({ behavior: "smooth" });

  // Clear the cart after successful checkout
  cart = [];
  renderCart();
}

// ============================================================
// FUNCTION: Print the receipt using the browser print dialog
// The @media print CSS we wrote hides everything except receipt
// ============================================================
function printReceipt() {
  window.print();
}

// ============================================================
// FUNCTION: Start a new sale (reset everything)
// ============================================================
function newSale() {
  cart = [];
  renderCart();
  document.getElementById("receipt-box").classList.add("hidden");
}

// ============================================================
// FUNCTION: Search products inside the sales picker
// ============================================================
function setupSalesSearch() {
  const input = document.getElementById("sales-search");
  if (!input) return;
  input.addEventListener("input", function () {
    const q = input.value.toLowerCase();
    const filtered = getProducts().filter(function (p) {
      return (
        p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      );
    });
    renderSalesProducts(filtered);
  });
}

// ============================================================
// PHASE 6 — ANALYTICS
// ============================================================

// We keep a reference to the Chart.js instance so we can
// destroy and rebuild it when new data comes in.
// If we didn't do this, Chart.js would draw on top of itself.
let monthlyChartInstance = null;

// ============================================================
// FUNCTION: Master function — loads ALL analytics at once
// ============================================================
function loadAnalytics() {
  const sales = JSON.parse(localStorage.getItem(SALES_KEY)) || [];
  const products = getProducts();

  renderAnalyticsKPIs(sales);
  renderBestSellersChart(sales);
  renderCategoryChart(sales, products);
  renderMonthlyChart(sales);
  renderSalesHistory(sales);
}

// ============================================================
// FUNCTION: Top 3 KPI cards
// ============================================================
function renderAnalyticsKPIs(sales) {
  const totalRevenue = sales.reduce(function (sum, s) {
    return sum + s.total;
  }, 0);

  const totalOrders = sales.length;

  // Avoid dividing by zero when no sales exist
  const avgOrder = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  document.getElementById("an-total-revenue").textContent =
    "₦" + totalRevenue.toLocaleString();
  document.getElementById("an-total-orders").textContent =
    totalOrders + " orders";
  document.getElementById("an-avg-order").textContent =
    "₦" + avgOrder.toLocaleString();
}

// ============================================================
// FUNCTION: Best selling products — CSS horizontal bar chart
// ============================================================
function renderBestSellersChart(sales) {
  const container = document.getElementById("best-sellers-chart");

  if (sales.length === 0) {
    container.innerHTML = '<p class="empty-msg">No sales data yet.</p>';
    return;
  }

  // ============================================================
  // LESSON: Building a frequency map with an object
  // We loop through every sale, then every item in that sale,
  // and tally up how many units of each product were sold.
  // The result looks like: { "Tractor tyre": 42, "Pump": 18 }
  // ============================================================
  const tally = {};
  sales.forEach(function (sale) {
    sale.items.forEach(function (item) {
      if (tally[item.name]) {
        tally[item.name] += item.quantity;
      } else {
        tally[item.name] = item.quantity;
      }
    });
  });

  // Convert the object into a sorted array of { name, qty } pairs
  // Object.keys() gives us all the product names as an array
  const sorted = Object.keys(tally)
    .map(function (name) {
      return { name: name, qty: tally[name] };
    })
    .sort(function (a, b) {
      return b.qty - a.qty;
    }) // highest first
    .slice(0, 5); // top 5 only

  // The highest qty sets the 100% bar width for scaling
  const max = sorted[0].qty;

  // Color palette for the bars
  const colors = ["#1D9E75", "#378ADD", "#EF9F27", "#D85A30", "#7F77DD"];

  container.innerHTML = sorted
    .map(function (item, index) {
      const pct = Math.round((item.qty / max) * 100);
      return `
      <div class="an-bar-row">
        <span class="an-bar-label">${item.name}</span>
        <div class="an-bar-track">
          <div class="an-bar-fill"
               style="width:${pct}%; background:${colors[index % colors.length]}">
          </div>
        </div>
        <span class="an-bar-value">${item.qty} sold</span>
      </div>`;
    })
    .join("");
}

// ============================================================
// FUNCTION: Revenue by category — CSS horizontal bar chart
// ============================================================
function renderCategoryChart(sales, products) {
  const container = document.getElementById("category-chart");

  if (sales.length === 0) {
    container.innerHTML = '<p class="empty-msg">No sales data yet.</p>';
    return;
  }

  // Build a map of category → total revenue
  // We cross-reference the sale item ID with our products
  // to find the category, then add to that category's total
  const catRevenue = {};

  sales.forEach(function (sale) {
    sale.items.forEach(function (item) {
      // Find the product to get its category
      const product = products.find(function (p) {
        return p.id === item.id;
      });
      const cat = product ? product.category : "Other";

      if (catRevenue[cat]) {
        catRevenue[cat] += item.subtotal;
      } else {
        catRevenue[cat] = item.subtotal;
      }
    });
  });

  const sorted = Object.keys(catRevenue)
    .map(function (cat) {
      return { cat: cat, revenue: catRevenue[cat] };
    })
    .sort(function (a, b) {
      return b.revenue - a.revenue;
    })
    .slice(0, 5);

  if (sorted.length === 0) {
    container.innerHTML = '<p class="empty-msg">No data yet.</p>';
    return;
  }

  const max = sorted[0].revenue;
  const colors = ["#1D9E75", "#378ADD", "#EF9F27", "#D85A30", "#7F77DD"];

  container.innerHTML = sorted
    .map(function (item, index) {
      const pct = Math.round((item.revenue / max) * 100);
      // Format large numbers: 1200000 → ₦1.2M
      const label =
        item.revenue >= 1000000
          ? "₦" + (item.revenue / 1000000).toFixed(1) + "M"
          : "₦" + Math.round(item.revenue / 1000) + "K";

      return `
      <div class="an-bar-row">
        <span class="an-bar-label">${item.cat}</span>
        <div class="an-bar-track">
          <div class="an-bar-fill"
               style="width:${pct}%; background:${colors[index % colors.length]}">
          </div>
        </div>
        <span class="an-bar-value">${label}</span>
      </div>`;
    })
    .join("");
}

// ============================================================
// FUNCTION: Monthly revenue — real Chart.js bar chart
// ============================================================
function renderMonthlyChart(sales) {
  // ============================================================
  // LESSON: Grouping data by month
  // We loop through all sales and group their totals by
  // "YYYY-MM" (e.g. "2026-04"). This gives us one number
  // per month which Chart.js will draw as a bar.
  // ============================================================
  const monthMap = {};

  sales.forEach(function (sale) {
    const d = new Date(sale.date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0"); // "04"
    const key = year + "-" + month; // "2026-04"

    if (monthMap[key]) {
      monthMap[key] += sale.total;
    } else {
      monthMap[key] = sale.total;
    }
  });

  // Sort months chronologically and take last 6
  const keys = Object.keys(monthMap).sort().slice(-6);

  // Turn "2026-04" into a readable label like "Apr 2026"
  const labels = keys.map(function (key) {
    const parts = key.split("-");
    const d = new Date(parts[0], parts[1] - 1, 1);
    return d.toLocaleDateString("en-NG", { month: "short", year: "numeric" });
  });

  const values = keys.map(function (key) {
    return Math.round(monthMap[key]);
  });

  const canvas = document.getElementById("monthly-chart");
  if (!canvas) return;

  // Destroy the old chart before drawing a new one
  // This prevents Chart.js from layering charts on top of each other
  if (monthlyChartInstance) {
    monthlyChartInstance.destroy();
  }

  // If no data, show a placeholder message
  if (keys.length === 0) {
    canvas.style.display = "none";
    const parent = canvas.parentElement;
    if (!parent.querySelector(".empty-msg")) {
      const msg = document.createElement("p");
      msg.className = "empty-msg";
      msg.textContent = "Make some sales to see the chart.";
      parent.appendChild(msg);
    }
    return;
  }

  canvas.style.display = "block";

  // Build the Chart.js chart
  monthlyChartInstance = new Chart(canvas, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Revenue (₦)",
          data: values,
          backgroundColor: "#1D9E75",
          borderRadius: 5,
          borderSkipped: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            // Format tooltip values as ₦ currency
            label: function (ctx) {
              return " ₦" + ctx.raw.toLocaleString();
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 11 }, color: "#888" },
        },
        y: {
          grid: { color: "rgba(0,0,0,0.05)" },
          ticks: {
            font: { size: 11 },
            color: "#888",
            // Format Y axis: 1200000 → ₦1.2M
            callback: function (value) {
              if (value >= 1000000)
                return "₦" + (value / 1000000).toFixed(1) + "M";
              if (value >= 1000) return "₦" + (value / 1000).toFixed(0) + "K";
              return "₦" + value;
            },
          },
        },
      },
    },
  });
}

// ============================================================
// FUNCTION: Sales history table
// ============================================================
function renderSalesHistory(sales) {
  const tbody = document.getElementById("sales-history-body");
  if (!tbody) return;

  if (sales.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align:center;padding:24px;color:#888;">
          No sales recorded yet.
        </td>
      </tr>`;
    return;
  }

  // Show most recent sales first — .slice().reverse() avoids mutating original
  const recent = sales.slice().reverse().slice(0, 20);

  tbody.innerHTML = recent
    .map(function (sale) {
      const dateStr = new Date(sale.date).toLocaleDateString("en-NG", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const itemCount = sale.items.reduce(function (sum, i) {
        return sum + i.quantity;
      }, 0);

      return `
      <tr>
        <td>${sale.receipt}</td>
        <td>${dateStr}</td>
        <td>${itemCount} item${itemCount !== 1 ? "s" : ""}</td>
        <td>₦${sale.total.toLocaleString()}</td>
      </tr>`;
    })
    .join("");
}

// ============================================================
// FUNCTION: Export sales history to CSV file
// ============================================================
// LESSON: Creating and downloading a file from JavaScript
// We build a CSV string, wrap it in a Blob (binary object),
// create a temporary link, click it automatically, then remove it.
function exportCSV() {
  const sales = JSON.parse(localStorage.getItem(SALES_KEY)) || [];

  if (sales.length === 0) {
    alert("No sales data to export yet.");
    return;
  }

  // CSV header row
  let csv = "Receipt,Date,Product,Quantity,Subtotal,Sale Total\n";

  // One row per item in each sale
  sales.forEach(function (sale) {
    const dateStr = new Date(sale.date).toLocaleDateString("en-NG");
    sale.items.forEach(function (item) {
      csv +=
        [
          sale.receipt,
          dateStr,
          '"' + item.name + '"', // quotes handle commas in product names
          item.quantity,
          item.subtotal,
          sale.total,
        ].join(",") + "\n";
    });
  });

  // Create a downloadable Blob from the CSV string
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  // Create a hidden <a> tag, click it, then remove it
  const a = document.createElement("a");
  a.href = url;
  a.download = "agro-preciso-sales.csv";
  a.click();
  URL.revokeObjectURL(url); // free up memory
}

// ============================================================
// PHASE 7A — RESTOCK NOTIFICATIONS
// ============================================================

// ============================================================
// FUNCTION: Check stock levels and update the bell badge
// Call this whenever products or sales change
// ============================================================
function updateNotifications() {
  const products = getProducts();

  // Find all products that are low or out of stock
  const alerts = products.filter(function (p) {
    return p.quantity <= 5;
  });

  const badge = document.getElementById("notif-badge");
  const list = document.getElementById("notif-list");
  if (!badge || !list) return;

  if (alerts.length === 0) {
    badge.classList.add("hidden");
    list.innerHTML =
      '<p class="notif-empty">All products are well stocked.</p>';
    return;
  }

  // Show the count on the badge
  badge.classList.remove("hidden");
  badge.textContent = alerts.length;

  // Build the dropdown list
  list.innerHTML = alerts
    .map(function (p) {
      const isOut = p.quantity === 0;
      const color = isOut ? "#E24B4A" : "#EF9F27";
      const label = isOut ? "Out of stock" : p.quantity + " left";

      return `
      <div class="notif-item">
        <div class="notif-dot" style="background:${color}"></div>
        <div style="flex:1;">
          <div style="font-weight:500;">${p.name}</div>
          <div style="font-size:11px; color:var(--text-muted);">${label}</div>
        </div>
      </div>`;
    })
    .join("");
}

// ============================================================
// FUNCTION: Toggle notification panel open/closed
// ============================================================
function setupNotifications() {
  const btn = document.getElementById("notif-btn");
  const panel = document.getElementById("notif-panel");
  if (!btn || !panel) return;

  btn.addEventListener("click", function (e) {
    e.stopPropagation(); // prevent click from bubbling to document
    panel.classList.toggle("hidden");
  });

  // Close the panel when clicking anywhere else on the page
  document.addEventListener("click", function () {
    panel.classList.add("hidden");
  });
}

// ============================================================
// PHASE 7B — DARK MODE
// ============================================================

// ============================================================
// FUNCTION: Set up dark mode toggle
// We save the preference to localStorage so it persists
// even after the user closes and reopens the browser.
// ============================================================
function setupDarkMode() {
  var btn = document.getElementById("dark-mode-btn");
  var icon = document.getElementById("dark-mode-icon");
  if (!btn) return;

  // Apply saved preference immediately on load
  var saved = localStorage.getItem("ap_dark_mode");
  if (saved === "true") {
    document.body.classList.add("dark");
    if (icon) icon.textContent = "☀️";
  }

  btn.addEventListener("click", function () {
    var isDark = document.body.classList.toggle("dark");
    if (icon) icon.textContent = isDark ? "☀️" : "🌙";
    localStorage.setItem("ap_dark_mode", String(isDark));
  });
}

// ============================================================
// PHASE 7C — SUPPLIER LOG
// ============================================================

const SUPPLIERS_KEY = "ap_suppliers";

function getSuppliers() {
  return JSON.parse(localStorage.getItem(SUPPLIERS_KEY)) || [];
}

function saveSuppliers(suppliers) {
  localStorage.setItem(SUPPLIERS_KEY, JSON.stringify(suppliers));
}

// ============================================================
// FUNCTION: Render the supplier table
// ============================================================
function renderSuppliers() {
  const tbody = document.getElementById("supplier-table-body");
  const suppliers = getSuppliers();
  if (!tbody) return;

  if (suppliers.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align:center;padding:28px;color:#888;">
          No suppliers yet. Click "+ Add supplier" to get started.
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = suppliers
    .map(function (s) {
      const dateStr = s.lastDelivery
        ? new Date(s.lastDelivery).toLocaleDateString("en-NG", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "—";

      return `
      <tr>
        <td style="font-weight:500;">${s.name}</td>
        <td>${s.product}</td>
        <td>${s.phone}</td>
        <td>${dateStr}</td>
        <td>
          <button class="btn-edit"
            onclick="openEditSupplier('${s.id}')">Edit</button>
          <button class="btn-delete"
            onclick="deleteSupplier('${s.id}')">Delete</button>
        </td>
      </tr>`;
    })
    .join("");
}

// ============================================================
// FUNCTION: Open Add Supplier modal
// ============================================================
function openAddSupplierModal() {
  document.getElementById("supplier-modal-title").textContent = "Add supplier";
  document.getElementById("edit-supplier-id").value = "";
  document.getElementById("sup-name").value = "";
  document.getElementById("sup-product").value = "";
  document.getElementById("sup-phone").value = "";
  document.getElementById("sup-date").value = "";
  document.getElementById("supplier-modal").classList.remove("hidden");
}

// ============================================================
// FUNCTION: Open Edit Supplier modal pre-filled
// ============================================================
function openEditSupplier(id) {
  const supplier = getSuppliers().find(function (s) {
    return s.id === id;
  });
  if (!supplier) return;

  document.getElementById("supplier-modal-title").textContent = "Edit supplier";
  document.getElementById("edit-supplier-id").value = supplier.id;
  document.getElementById("sup-name").value = supplier.name;
  document.getElementById("sup-product").value = supplier.product;
  document.getElementById("sup-phone").value = supplier.phone;
  document.getElementById("sup-date").value = supplier.lastDelivery || "";
  document.getElementById("supplier-modal").classList.remove("hidden");
}

// ============================================================
// FUNCTION: Save supplier (add or edit)
// ============================================================
function saveSupplier() {
  const id = document.getElementById("edit-supplier-id").value;
  const name = document.getElementById("sup-name").value.trim();
  const product = document.getElementById("sup-product").value.trim();
  const phone = document.getElementById("sup-phone").value.trim();
  const date = document.getElementById("sup-date").value;

  if (!name || !product || !phone) {
    alert("Please fill in name, product, and phone.");
    return;
  }

  const suppliers = getSuppliers();

  if (id) {
    // Edit existing
    const idx = suppliers.findIndex(function (s) {
      return s.id === id;
    });
    if (idx !== -1) {
      suppliers[idx].name = name;
      suppliers[idx].product = product;
      suppliers[idx].phone = phone;
      suppliers[idx].lastDelivery = date;
    }
  } else {
    // Add new
    suppliers.push({
      id: "sup_" + Date.now(),
      name: name,
      product: product,
      phone: phone,
      lastDelivery: date,
    });
  }

  saveSuppliers(suppliers);
  renderSuppliers();
  document.getElementById("supplier-modal").classList.add("hidden");
}

// ============================================================
// FUNCTION: Delete a supplier
// ============================================================
function deleteSupplier(id) {
  if (!confirm("Delete this supplier?")) return;
  const updated = getSuppliers().filter(function (s) {
    return s.id !== id;
  });
  saveSuppliers(updated);
  renderSuppliers();
}

// ============================================================
// FUNCTION: Load and render the receipts page
// This is the MASTER function called when Receipts nav is clicked.
// It reads sales, updates the summary strip, then calls
// renderReceiptsList() to draw the individual cards.
// ============================================================
function loadReceipts(filterQuery) {
  let sales = JSON.parse(localStorage.getItem(SALES_KEY)) || [];

  // Show most recent first
  sales = sales.slice().reverse();

  // --- Update the 3 summary KPI cards at the top ---
  const totalRevenue = sales.reduce(function (sum, s) {
    return sum + s.total;
  }, 0);

  const totalCountEl = document.getElementById("rec-total-count");
  const totalRevEl = document.getElementById("rec-total-revenue");
  const latestDateEl = document.getElementById("rec-latest-date");

  // Guard: only update if elements exist on the page
  if (totalCountEl) totalCountEl.textContent = sales.length;
  if (totalRevEl) totalRevEl.textContent = "₦" + totalRevenue.toLocaleString();
  if (latestDateEl)
    latestDateEl.textContent =
      sales.length > 0
        ? new Date(sales[0].date).toLocaleDateString("en-NG", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "—";

  // --- Apply search filter if user typed something ---
  if (filterQuery) {
    const q = filterQuery.toLowerCase();
    sales = sales.filter(function (s) {
      const dateStr = new Date(s.date).toLocaleDateString("en-NG");
      return (
        s.receipt.toLowerCase().includes(q) || dateStr.toLowerCase().includes(q)
      );
    });
  }

  // --- Draw the receipt cards ---
  renderReceiptsList(sales);
}

// ============================================================
// FUNCTION: Draw the list of receipt cards
// ============================================================
function renderReceiptsList(sales) {
  const container = document.getElementById("receipts-list");
  if (!container) return;

  if (sales.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:48px 20px; color:var(--text-muted);">
        <div style="font-size:36px; margin-bottom:12px;">🧾</div>
        <p style="font-size:15px; font-weight:500; margin-bottom:6px;">No receipts yet</p>
        <p style="font-size:13px;">Complete a sale in the Sales page to see receipts here.</p>
      </div>`;
    return;
  }

  container.innerHTML = sales
    .map(function (sale) {
      // Format the date
      const dateStr = new Date(sale.date).toLocaleDateString("en-NG", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      // Format the time
      const timeStr = new Date(sale.date).toLocaleTimeString("en-NG", {
        hour: "2-digit",
        minute: "2-digit",
      });

      // Count total items sold in this transaction
      const itemCount = sale.items.reduce(function (sum, i) {
        return sum + i.quantity;
      }, 0);

      // Build a short summary of what was sold e.g. "Tractor tyre, Pump..."
      const itemSummary =
        sale.items
          .map(function (i) {
            return i.name;
          })
          .slice(0, 2) // show max 2 names
          .join(", ") +
        (sale.items.length > 2 ? " +" + (sale.items.length - 2) + " more" : "");

      return `
      <div class="receipt-card">
        <div class="receipt-icon">🧾</div>
        <div class="receipt-card-info">
          <div class="receipt-card-number">${sale.receipt}</div>
          <div class="receipt-card-meta">
            ${dateStr} &nbsp;·&nbsp; ${timeStr} &nbsp;·&nbsp;
            ${itemCount} item${itemCount !== 1 ? "s" : ""}
          </div>
          <div class="receipt-card-meta" style="margin-top:2px;">
            ${itemSummary}
          </div>
        </div>
        <div class="receipt-card-total">
          ₦${sale.total.toLocaleString()}
        </div>
        <div class="receipt-card-actions">
          <button class="btn-edit"
            onclick="openReprintModal('${sale.id}')">
            View &amp; reprint
          </button>
        </div>
      </div>`;
    })
    .join("");
}

// ============================================================
// FUNCTION: Open the reprint modal for a specific sale
// ============================================================
function openReprintModal(saleId) {
  const sales = JSON.parse(localStorage.getItem(SALES_KEY)) || [];
  const sale = sales.find(function (s) {
    return s.id === saleId;
  });
  if (!sale) return;

  // Remember which sale is open (used by the Print button)
  currentReprintSale = sale;

  const dateStr = new Date(sale.date).toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timeStr = new Date(sale.date).toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const itemLines = sale.items
    .map(function (item) {
      return `<div class="receipt-line">
      <span>${item.name} x${item.quantity}</span>
      <span>₦${item.subtotal.toLocaleString()}</span>
    </div>`;
    })
    .join("");

  document.getElementById("reprint-content").innerHTML = `
    <div class="receipt-center" style="font-weight:700; font-size:14px;">
      AGRO PRECISO LTD
    </div>
    <div class="receipt-center">Farm Equipment &amp; Tools</div>
    <div class="receipt-center" style="font-size:11px; color:#888;">
      Lagos, Nigeria
    </div>
    <hr class="receipt-divider"/>
    <div class="receipt-line">
      <span>Receipt #</span><span>${sale.receipt}</span>
    </div>
    <div class="receipt-line">
      <span>Date</span><span>${dateStr} ${timeStr}</span>
    </div>
    <hr class="receipt-divider"/>
    ${itemLines}
    <hr class="receipt-divider"/>
    <div class="receipt-total-line">
      <span>TOTAL</span>
      <span>₦${sale.total.toLocaleString()}</span>
    </div>
    <hr class="receipt-divider"/>
    <div class="receipt-center" style="font-size:11px; color:#888;">
      Thank you for your business!
    </div>`;

  document.getElementById("reprint-modal").classList.remove("hidden");
}

// ============================================================
// FUNCTION: Reprint — uses the same window.print() trick.
// We temporarily swap the print target to the modal content.
// ============================================================
function reprintReceipt() {
  if (!currentReprintSale) return;

  // The @media print CSS hides everything except #receipt-content.
  // We temporarily give reprint-content the same id so it prints.
  const el = document.getElementById("reprint-content");
  const originalId = el.id;
  el.id = "receipt-content"; // trick the CSS
  window.print();
  el.id = originalId; // restore original id
}

// ============================================================
// LOGO UPLOAD
// ============================================================
function setupLogoUpload() {
  var logoBox = document.getElementById("sidebar-logo-box");
  var fileInput = document.getElementById("logo-upload-input");
  if (!logoBox || !fileInput) return;

  // On page load — check if a logo was previously saved
  var savedLogo = localStorage.getItem("ap_logo");
  if (savedLogo) {
    logoBox.innerHTML = '<img src="' + savedLogo + '" alt="Logo"/>';
  }

  // Clicking the box opens the file picker
  logoBox.addEventListener("click", function () {
    fileInput.click();
  });

  // When user picks a file
  fileInput.addEventListener("change", function () {
    var file = fileInput.files[0];
    if (!file) return;

    // ============================================================
    // LESSON: FileReader API
    // A FileReader reads a file from the computer.
    // readAsDataURL() converts the image into a long base64 text
    // string that starts with "data:image/png;base64,..."
    // We store that string in localStorage and use it as the
    // src of an <img> tag — browsers understand this format.
    // ============================================================
    var reader = new FileReader();

    reader.onload = function (e) {
      var imageData = e.target.result;

      // Save the image data permanently in localStorage
      localStorage.setItem("ap_logo", imageData);

      // Show it immediately in the sidebar
      logoBox.innerHTML = '<img src="' + imageData + '" alt="Logo"/>';
    };

    // This line starts the reading process
    reader.readAsDataURL(file);
  });
}

// ============================================================
// USER MANAGEMENT
// ============================================================

var USERS_KEY = "ap_users";

// ============================================================
// LESSON: We seed default users on first load.
// If no users exist in localStorage yet, we create the
// default accounts so the app always has at least one admin.
// ============================================================
function seedDefaultUsers() {
  var existing = localStorage.getItem(USERS_KEY);
  if (existing) return; // already seeded — don't overwrite

  var defaults = [
    {
      id: "u_1",
      username: "admin",
      password: "agro2024",
      role: "Admin",
      status: "active",
    },
    {
      id: "u_2",
      username: "manager",
      password: "agro1234",
      role: "Manager",
      status: "active",
    },
    {
      id: "u_3",
      username: "staff",
      password: "staff123",
      role: "Staff",
      status: "active",
    },
  ];

  localStorage.setItem(USERS_KEY, JSON.stringify(defaults));
}

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// ============================================================
// FUNCTION: Render users table
// ============================================================
function renderUsers(filterQuery) {
  var tbody = document.getElementById("user-table-body");
  if (!tbody) return;

  var users = getUsers();

  // Apply search filter if provided
  if (filterQuery) {
    var q = filterQuery.toLowerCase();
    users = users.filter(function (u) {
      return (
        u.username.toLowerCase().includes(q) || u.role.toLowerCase().includes(q)
      );
    });
  }

  if (users.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="4" style="text-align:center;padding:24px;color:#888;">No users found.</td></tr>';
    return;
  }

  // Get currently logged in user so we can protect their account
  var currentUser = JSON.parse(localStorage.getItem("ap_user") || "{}");

  tbody.innerHTML = users
    .map(function (u) {
      // Decide role badge color class
      var roleClass = "role-staff";
      if (u.role === "Admin") roleClass = "role-admin";
      if (u.role === "Manager") roleClass = "role-manager";

      var statusText =
        u.status === "active"
          ? '<span class="status-active">● Active</span>'
          : '<span class="status-inactive">● Inactive</span>';

      // Prevent deleting yourself
      var isSelf = u.username === currentUser.username;
      var deleteBtn = isSelf
        ? '<span style="font-size:11px;color:var(--text-muted);">Current user</span>'
        : '<button class="btn-delete" onclick="deleteUser(\'' +
          u.id +
          "')\">Delete</button>";

      return (
        "<tr>" +
        '<td style="font-weight:500;">' +
        u.username +
        "</td>" +
        '<td><span class="role-badge ' +
        roleClass +
        '">' +
        u.role +
        "</span></td>" +
        "<td>" +
        statusText +
        "</td>" +
        "<td>" +
        '<button class="btn-edit" onclick="openEditUser(\'' +
        u.id +
        "')\">Edit</button> " +
        deleteBtn +
        "</td>" +
        "</tr>"
      );
    })
    .join("");
}

// ============================================================
// FUNCTION: Open Add User modal
// ============================================================
function openAddUserModal() {
  document.getElementById("user-modal-title").textContent = "Add user";
  document.getElementById("edit-user-id").value = "";
  document.getElementById("user-input-name").value = "";
  document.getElementById("user-input-password").value = "";
  document.getElementById("user-input-role").value = "Staff";
  document.getElementById("user-input-status").value = "active";
  document.getElementById("user-modal").classList.remove("hidden");
}

// ============================================================
// FUNCTION: Open Edit User modal pre-filled
// ============================================================
function openEditUser(id) {
  var user = getUsers().find(function (u) {
    return u.id === id;
  });
  if (!user) return;

  document.getElementById("user-modal-title").textContent = "Edit user";
  document.getElementById("edit-user-id").value = user.id;
  document.getElementById("user-input-name").value = user.username;
  document.getElementById("user-input-password").value = "";
  document.getElementById("user-input-role").value = user.role;
  document.getElementById("user-input-status").value = user.status;
  document.getElementById("user-modal").classList.remove("hidden");
}

// ============================================================
// FUNCTION: Save user (handles both add and edit)
// ============================================================
function saveUser() {
  var id = document.getElementById("edit-user-id").value;
  var username = document.getElementById("user-input-name").value.trim();
  var password = document.getElementById("user-input-password").value;
  var role = document.getElementById("user-input-role").value;
  var status = document.getElementById("user-input-status").value;

  if (!username) {
    alert("Please enter a username.");
    return;
  }

  var users = getUsers();

  if (id) {
    // --- EDIT MODE ---
    var idx = users.findIndex(function (u) {
      return u.id === id;
    });
    if (idx !== -1) {
      users[idx].username = username;
      users[idx].role = role;
      users[idx].status = status;
      // Only update password if a new one was typed
      if (password) {
        users[idx].password = password;
      }
    }
  } else {
    // --- ADD MODE ---
    if (!password) {
      alert("Please enter a password for the new user.");
      return;
    }

    // Check username is not already taken
    var taken = users.find(function (u) {
      return u.username === username;
    });
    if (taken) {
      alert("That username is already taken. Please choose another.");
      return;
    }

    users.push({
      id: "u_" + Date.now(),
      username: username,
      password: password,
      role: role,
      status: status,
    });
  }

  saveUsers(users);
  renderUsers();
  document.getElementById("user-modal").classList.add("hidden");

  // Also update login.html's USERS array by syncing from localStorage
  // (login.html reads from localStorage via ap_users key)
}

// ============================================================
// FUNCTION: Delete a user
// ============================================================
function deleteUser(id) {
  var currentUser = JSON.parse(localStorage.getItem("ap_user") || "{}");
  var user = getUsers().find(function (u) {
    return u.id === id;
  });

  if (!user) return;

  // Safety check — never delete yourself
  if (user.username === currentUser.username) {
    alert("You cannot delete your own account.");
    return;
  }

  if (!confirm('Delete user "' + user.username + '"? This cannot be undone.'))
    return;

  var updated = getUsers().filter(function (u) {
    return u.id !== id;
  });
  saveUsers(updated);
  renderUsers();
}

// ============================================================
// FUNCTION: Setup user search
// ============================================================
function setupUserSearch() {
  var input = document.getElementById("user-search");
  if (!input) return;
  input.addEventListener("input", function () {
    renderUsers(input.value);
  });
}

// ============================================================
// MASTER STARTUP — one single DOMContentLoaded block
// Everything that needs to run on page load goes here.
// This replaces ALL previous DOMContentLoaded blocks.
// ============================================================
document.addEventListener("DOMContentLoaded", function () {
  // --- 1. AUTH: check login before anything else ---
  var loggedIn = localStorage.getItem("ap_logged_in");
  if (!loggedIn || loggedIn !== "true") {
    window.location.href = "/agro-preciso/login.html";
    return;
  }

  // --- 2. CORE UI setup ---
  showDate();
  loadUserInfo();
  setupNavigation();
  setupLogout();

  // --- 3. DARK MODE ---
  // This must run early so the theme applies before content loads
  setupDarkMode();

  // --- 4. NOTIFICATIONS ---
  setupNotifications();
  updateNotifications();

  // --- 5. LOGO ---
  setupLogoUpload();
  seedDefaultUsers();

  // --- 6. DASHBOARD (default page on load) ---
  loadDashboard();

  // --- 7. PRODUCT BUTTONS ---
  var openBtn = document.getElementById("open-add-modal");
  if (openBtn) openBtn.addEventListener("click", openAddModal);

  var closeBtn = document.getElementById("close-modal");
  if (closeBtn) closeBtn.addEventListener("click", closeModal);

  var saveBtn = document.getElementById("save-product");
  if (saveBtn) saveBtn.addEventListener("click", saveProduct);

  var overlay = document.getElementById("product-modal");
  if (overlay) {
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeModal();
    });
  }

  setupProductSearch();

  // --- 8. SALES / CART BUTTONS ---
  var checkoutBtn = document.getElementById("checkout-btn");
  if (checkoutBtn) checkoutBtn.addEventListener("click", checkout);

  var clearBtn = document.getElementById("clear-cart-btn");
  if (clearBtn)
    clearBtn.addEventListener("click", function () {
      cart = [];
      renderCart();
    });

  var printBtn = document.getElementById("print-btn");
  if (printBtn) printBtn.addEventListener("click", printReceipt);

  var newSaleBtn = document.getElementById("new-sale-btn");
  if (newSaleBtn) newSaleBtn.addEventListener("click", newSale);

  setupSalesSearch();

  // --- 9. ANALYTICS ---
  var exportBtn = document.getElementById("export-csv-btn");
  if (exportBtn) exportBtn.addEventListener("click", exportCSV);

  // --- 10. RECEIPTS ---
  var recSearch = document.getElementById("receipt-search");
  if (recSearch) {
    recSearch.addEventListener("input", function () {
      loadReceipts(recSearch.value);
    });
  }

  var clearReceiptsBtn = document.getElementById("clear-receipts-btn");
  if (clearReceiptsBtn) {
    clearReceiptsBtn.addEventListener("click", function () {
      if (confirm("Delete ALL sales history? This cannot be undone.")) {
        localStorage.removeItem(SALES_KEY);
        loadReceipts();
        loadDashboard();
        updateNotifications();
      }
    });
  }

  var closeReprint = document.getElementById("close-reprint-btn");
  if (closeReprint) {
    closeReprint.addEventListener("click", function () {
      document.getElementById("reprint-modal").classList.add("hidden");
      currentReprintSale = null;
    });
  }

  var doPrint = document.getElementById("do-reprint-btn");
  if (doPrint) doPrint.addEventListener("click", reprintReceipt);

  var reprintOverlay = document.getElementById("reprint-modal");
  if (reprintOverlay) {
    reprintOverlay.addEventListener("click", function (e) {
      if (e.target === reprintOverlay) {
        reprintOverlay.classList.add("hidden");
        currentReprintSale = null;
      }
    });
  }

  // --- 11. SUPPLIERS ---
  var openSupBtn = document.getElementById("open-supplier-modal");
  if (openSupBtn) openSupBtn.addEventListener("click", openAddSupplierModal);

  var closeSupBtn = document.getElementById("close-supplier-modal");
  if (closeSupBtn)
    closeSupBtn.addEventListener("click", function () {
      document.getElementById("supplier-modal").classList.add("hidden");
    });

  var saveSupBtn = document.getElementById("save-supplier-btn");
  if (saveSupBtn) saveSupBtn.addEventListener("click", saveSupplier);

  var supOverlay = document.getElementById("supplier-modal");
  if (supOverlay) {
    supOverlay.addEventListener("click", function (e) {
      if (e.target === supOverlay) {
        supOverlay.classList.add("hidden");
      }
    });
  }

  // --- 12. USERS ---
  var openUserBtn = document.getElementById("open-user-modal");
  if (openUserBtn) openUserBtn.addEventListener("click", openAddUserModal);

  var closeUserBtn = document.getElementById("close-user-modal");
  if (closeUserBtn)
    closeUserBtn.addEventListener("click", function () {
      document.getElementById("user-modal").classList.add("hidden");
    });

  var saveUserBtn = document.getElementById("save-user-btn");
  if (saveUserBtn) saveUserBtn.addEventListener("click", saveUser);

  var userOverlay = document.getElementById("user-modal");
  if (userOverlay) {
    userOverlay.addEventListener("click", function (e) {
      if (e.target === userOverlay) {
        userOverlay.classList.add("hidden");
      }
    });
  }

  setupUserSearch();
});
