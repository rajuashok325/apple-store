(function(){
  const token=()=>localStorage.getItem("techstore_token");
  async function api(path,options={}){
    const headers=Object.assign({"Content-Type":"application/json"},options.headers||{});
    if(token())headers.Authorization="Bearer "+token();
    const r=await fetch(path,{...options,headers});
    const d=r.status===204?null:await r.json().catch(()=>null);
    if(!r.ok)throw new Error(d?.error||"Request failed");
    return d;
  }
  function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);}
  async function loginPage(){
    const form=document.querySelector("#admin-login");if(!form)return;
    form.addEventListener("submit",async e=>{
      e.preventDefault();const body=Object.fromEntries(new FormData(form));
      try{const d=await api("/api/auth/login",{method:"POST",body:JSON.stringify(body)});if(d.user.role!=="admin")throw new Error("Administrator access required");localStorage.setItem("techstore_token",d.token);location.assign("/admin/index.html");}catch(e){document.querySelector("#admin-message").textContent=e.message;}
    });
  }
  async function route(){
    if(!location.pathname.endsWith("/admin/index.html")&&!location.pathname.endsWith("/admin/"))return;
    if(!token())return location.assign("/admin/login.html");
    const hash=location.hash||"#dashboard";
    if(hash==="#dashboard")loadDashboard();
    if(hash==="#products")loadProducts();
    if(hash==="#categories")loadCategories();
    if(hash==="#users")loadUsers();
    if(hash==="#orders")loadOrders();
    if(hash==="#inventory")loadInventory();
  }
  async function loadDashboard(){
    try{const d=await api("/api/admin/dashboard");document.querySelector("#admin-content").innerHTML=`<h1>Dashboard</h1><div class="admin-stats"><div class="admin-stat"><strong>${d.products}</strong>Products</div><div class="admin-stat"><strong>${d.users}</strong>Users</div><div class="admin-stat"><strong>${d.orders}</strong>Orders</div><div class="admin-stat"><strong>$${d.revenue}</strong>Revenue</div></div>`;}catch(e){document.querySelector("#admin-content").textContent=e.message;}
  }
  async function loadProducts(){
    try{const p=await api("/api/products");document.querySelector("#admin-content").innerHTML=`<h1>Products</h1><table class="admin-table"><thead><tr><th>Name</th><th>Price</th><th>Slug</th></tr></thead><tbody>${p.map(v=>`<tr><td>${esc(v.name)}</td><td>$${v.base_price}</td><td>${esc(v.slug)}</td></tr>`).join("")}</tbody></table>`;}catch(e){document.querySelector("#admin-content").textContent=e.message;}
  }
  async function loadCategories(){try{const c=await api("/api/categories");document.querySelector("#admin-content").innerHTML=`<h1>Categories</h1><table class="admin-table"><thead><tr><th>Name</th><th>Slug</th></tr></thead><tbody>${c.map(v=>`<tr><td>${esc(v.name)}</td><td>${esc(v.slug)}</td></tr>`).join("")}</tbody></table>`;}catch(e){document.querySelector("#admin-content").textContent=e.message;}}
  async function loadUsers(){try{const u=await api("/api/admin/users");document.querySelector("#admin-content").innerHTML=`<h1>Users</h1><table class="admin-table"><thead><tr><th>Email</th><th>Name</th><th>Role</th><th>Active</th></tr></thead><tbody>${u.map(v=>`<tr><td>${esc(v.email)}</td><td>${esc(v.first_name)} ${esc(v.last_name)}</td><td>${esc(v.role)}</td><td>${v.is_active?"Yes":"No"}</td></tr>`).join("")}</tbody></table>`;}catch(e){document.querySelector("#admin-content").textContent=e.message;}}
  async function loadOrders(){try{const o=await api("/api/admin/orders");document.querySelector("#admin-content").innerHTML=`<h1>Orders</h1><table class="admin-table"><thead><tr><th>Number</th><th>Customer</th><th>Status</th><th>Total</th></tr></thead><tbody>${o.map(v=>`<tr><td>${esc(v.order_number)}</td><td>${esc(v.email)}</td><td>${esc(v.status)}</td><td>$${v.total}</td></tr>`).join("")}</tbody></table>`;}catch(e){document.querySelector("#admin-content").textContent=e.message;}}
  async function loadInventory(){try{const d=await api("/api/admin/dashboard");document.querySelector("#admin-content").innerHTML=`<h1>Inventory</h1>${d.low_stock.length?`<table class="admin-table"><thead><tr><th>Product</th><th>SKU</th><th>Available</th></tr></thead><tbody>${d.low_stock.map(v=>`<tr><td>${esc(v.name)}</td><td>${esc(v.sku)}</td><td>${v.available}</td></tr>`).join("")}</tbody></table>`:"<p>No low-stock items.</p>"}`;}catch(e){document.querySelector("#admin-content").textContent=e.message;}}
  document.addEventListener("DOMContentLoaded",()=>{loginPage();route();addEventListener("hashchange",route);});
})();
