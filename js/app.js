(function(){
  const qs = s => document.querySelector(s);
  const qsa = s => Array.from(document.querySelectorAll(s));

  const tabs = qsa('.tab-btn');
  const panels = qsa('.tab-panel');
  const searchInput = qs('#search');

  const productsList = qs('#products-list');
  const prodAdminList = qs('#products-admin-list');
  const productsForm = qs('#product-form');

  const customersList = qs('#customers-list');
  const customerForm = qs('#customer-form');
  const customerSelect = qs('#customer-select');

  const ordersList = qs('#orders-list');

  let CART = [];
  const TAX = 0.08;

  function showTab(tabName){
    panels.forEach(p => p.id === tabName ? p.classList.remove('hidden') : p.classList.add('hidden'));
    tabs.forEach(t => t.dataset.tab === tabName ? t.classList.add('active') : t.classList.remove('active'));
  }

  function renderProducts(category, filter){
    const all = getProducts();
    const items = all.filter(p => (!category || p.category === category) && (!filter || p.name.toLowerCase().includes(filter.toLowerCase())));
    productsList.innerHTML = items.map(p => `
      <div class="product-card">
        <img src="${p.img}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'" />
        <div class="meta">
          <div>
            <strong>${p.name}</strong>
            <div class="muted">LKR ${p.price.toFixed(2)}</div>
          </div>
          <div>
            <button class="btn add-to-cart" data-id="${p.id}">Add</button>
          </div>
        </div>
      </div>
    `).join('')
  }

  function renderProductsAdmin(){
    const items = getProducts();
    prodAdminList.innerHTML = items.map(p=>`
      <div class="list-row">
        <div>
          <strong>${p.name}</strong><div class="muted">${p.category} • LKR ${p.price.toFixed(2)}</div>
        </div>
        <div>
          <button class="btn small edit-prod" data-id="${p.id}">Edit</button>
          <button class="btn ghost small delete-prod" data-id="${p.id}">Delete</button>
        </div>
      </div>
    `).join('')
  }

  function renderCustomers(){
    const items = getCustomers();
    customersList.innerHTML = items.map(c=>`
      <div class="list-row">
        <div><strong>${c.name}</strong><div class="muted">${c.phone || ''}</div></div>
        <div>
          <button class="btn small edit-cust" data-id="${c.id}">Edit</button>
          <button class="btn ghost small delete-cust" data-id="${c.id}">Delete</button>
        </div>
      </div>
    `).join('')

    const opts = ['<option value="">Walk-in</option>'].concat(items.map(c=>`<option value="${c.id}">${c.name}</option>`)).join('')
    customerSelect.innerHTML = opts;
  }

  function renderOrders(){
    const items = getOrders();
    ordersList.innerHTML = items.map(o=>`
      <div class="list-row">
        <div>
          <strong>Order #${o.id}</strong>
          <div class="muted">${new Date(o.created).toLocaleString()} • ${o.items.length} items • LKR ${o.total.toFixed(2)}</div>
        </div>
        <div>
          <button class="btn small view-order" data-id="${o.id}">View</button>
        </div>
      </div>
    `).join('')
  }

  function renderCart(){
    const el = qs('#cart-items');
    if(CART.length === 0) el.innerHTML = '<div class="muted">Cart is empty</div>'
    else el.innerHTML = CART.map(ci=>{
      return `
        <div class="cart-item">
          <div>${ci.name} x ${ci.qty}</div>
          <div>
            <span>LKR ${(ci.qty * ci.price).toFixed(2)}</span>
            <button class="btn ghost small inc" data-id="${ci.id}">+</button>
            <button class="btn ghost small dec" data-id="${ci.id}">-</button>
            <button class="btn ghost small rm" data-id="${ci.id}">x</button>
          </div>
        </div>
      `
    }).join('')

    const subtotal = CART.reduce((s,i)=> s + i.price * i.qty, 0);
    const tax = subtotal * TAX;
    const total = subtotal + tax;
    qs('#subtotal').textContent = subtotal.toFixed(2);
    qs('#tax').textContent = tax.toFixed(2);
    qs('#total').textContent = total.toFixed(2);
  }

  function addToCart(prodId){
    const prod = getProducts().find(p=>p.id===prodId);
    if(!prod) return;
    const existing = CART.find(c=>c.id===prodId);
    if(existing) existing.qty += 1; else CART.push({id:prod.id,name:prod.name,price:prod.price,qty:1});
    renderCart();
  }
  function changeQty(id, delta){
    const item = CART.find(c=>c.id===id); if(!item) return;
    item.qty += delta; if(item.qty <= 0) CART = CART.filter(c=>c.id!==id);
    renderCart();
  }
  function removeFromCart(id){ CART = CART.filter(c=>c.id!==id); renderCart(); }
  function clearCart(){ CART = []; renderCart(); }

  function placeOrder(){
    if(CART.length === 0) return alert('Cart is empty');
    const customerId = customerSelect.value || null;
    const subtotal = CART.reduce((s,i)=> s + i.price * i.qty, 0);
    const tax = subtotal * TAX;
    const total = subtotal + tax;
    const order = {
      id: uid('ord'),
      items: CART.map(i=>({id:i.id,name:i.name,price:i.price,qty:i.qty})),
      customerId: customerId || null,
      subtotal, tax, total,
      created: Date.now()
    }
    addOrder(order);
    clearCart();
    renderOrders();
    alert('Order placed — ID: ' + order.id);
  }

  function exportSalesCSV(){
    const orders = getOrders();
    const rows = [['OrderID','Date','Customer','ItemsCount','Total']];
    orders.forEach(o=>{
      const date = new Date(o.created).toLocaleString();
      const cust = (o.customerId && getCustomers().find(c=>c.id===o.customerId)?.name) || 'Walk-in';
      rows.push([o.id, date, cust, o.items.length, o.total.toFixed(2)]);
    });
    exportCSV('grillmaster_sales.csv', rows);
  }

  function wire(){
    tabs.forEach(t=> t.addEventListener('click', ()=> showTab(t.dataset.tab)));

    qsa('.cat-btn').forEach(btn => btn.addEventListener('click', e => {
      qsa('.cat-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      renderProducts(btn.dataset.cat);
    }));

    productsList.addEventListener('click', e=>{
      if(e.target.matches('.add-to-cart')){
        addToCart(e.target.dataset.id);
      }
    });

    qs('#cart-items').addEventListener('click', e=>{
      if(e.target.matches('.inc')) changeQty(e.target.dataset.id, 1);
      if(e.target.matches('.dec')) changeQty(e.target.dataset.id, -1);
      if(e.target.matches('.rm')) removeFromCart(e.target.dataset.id);
    });

    qs('#clear-cart').addEventListener('click', clearCart);
    qs('#place-order').addEventListener('click', placeOrder);

    searchInput.addEventListener('input', ()=> renderProducts(null, searchInput.value));

    productsForm.addEventListener('submit', e=>{
      e.preventDefault();
      const name = qs('#prod-name').value.trim();
      const price = parseFloat(qs('#prod-price').value);
      const category = qs('#prod-cat').value;
      const img = qs('#prod-img')?.value.trim() || '/assets/image/noimg.jpg';
      const id = qs('#product-form').dataset.editId || uid('p');
      upsertProduct({id,name,price,category,img});
      qs('#product-form').reset(); delete qs('#product-form').dataset.editId;
      renderProductsAdmin(); renderProducts();
    });

    qs('#prod-clear').addEventListener('click', ()=>{productsForm.reset(); delete productsForm.dataset.editId});

    prodAdminList.addEventListener('click', e=>{
      if(e.target.matches('.edit-prod')){
        const id = e.target.dataset.id; const prod = getProducts().find(p=>p.id===id);
        qs('#prod-name').value = prod.name; qs('#prod-price').value = prod.price; qs('#prod-cat').value = prod.category; qs('#prod-img').value = prod.img; productsForm.dataset.editId = prod.id;
      }
      if(e.target.matches('.delete-prod')){
        if(confirm('Delete product?')){ deleteProduct(e.target.dataset.id); renderProductsAdmin(); renderProducts(); }
      }
    });

    customerForm.addEventListener('submit', e=>{
      e.preventDefault();
      const id = customerForm.dataset.editId || uid('c');
      const name = qs('#cust-name').value.trim();
      const phone = qs('#cust-phone').value.trim();
      upsertCustomer({id,name,phone});
      customerForm.reset(); delete customerForm.dataset.editId; renderCustomers();
    });
    qs('#cust-clear').addEventListener('click', ()=>{customerForm.reset(); delete customerForm.dataset.editId});

    customersList.addEventListener('click', e=>{
      if(e.target.matches('.edit-cust')){
        const id = e.target.dataset.id; const c = getCustomers().find(x=>x.id===id);
        qs('#cust-name').value = c.name; qs('#cust-phone').value = c.phone; customerForm.dataset.editId = c.id;
      }
      if(e.target.matches('.delete-cust')){
        if(confirm('Delete customer?')){ deleteCustomer(e.target.dataset.id); renderCustomers(); }
      }
    });

    ordersList.addEventListener('click', e=>{
      if(e.target.matches('.view-order')){
        const id = e.target.dataset.id; const o = getOrders().find(x=>x.id===id);
        if(!o) return;
        const details = o.items.map(i => `${i.name} x ${i.qty} — LKR ${ (i.qty*i.price).toFixed(2) }`).join('\n');
        alert(`Order ${o.id}\n\n${details}\n\nTotal: LKR ${o.total.toFixed(2)}`);
      }
    });

    qs('#export-sales')?.addEventListener('click', exportSalesCSV);
  }

  function init(){
    showTab('menu');
    renderProducts('burgers');
    renderProductsAdmin();
    renderCustomers();
    renderOrders();
    renderCart();
    wire();
  }

  init();
})();