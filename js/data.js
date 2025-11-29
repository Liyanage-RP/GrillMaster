const STORAGE_KEYS = {
  PRODUCTS: 'gm_products',
  CUSTOMERS: 'gm_customers',
  ORDERS: 'gm_orders'
};

const DEFAULT_PRODUCTS = [
  {id: 'p1', name: 'Classic Burger', price: 550, category: 'burgers', img: '/assets/image/burger1.jpg'},
  {id: 'p2', name: 'Cheese Burger', price: 650, category: 'burgers', img: '/assets/image/burger2.jpg'},
  {id: 'p3', name: 'Fries (Regular)', price: 180, category: 'sides', img: '/assets/image/fries.jpg'},
  {id: 'p4', name: 'Coke (330ml)', price: 120, category: 'drinks', img: '/assets/image/coke.png'}
];

function load(key){
  try{
    const raw = localStorage.getItem(key);
    if(!raw) return null;
    return JSON.parse(raw);
  }catch(e){console.error('Load parse error', e); return null}
}
function save(key, value){
  localStorage.setItem(key, JSON.stringify(value));
}

function fixImagePaths(products){
  return products.map(p => {
    if(p.img && !p.img.startsWith('http')){
      // Fix common path issues - replace /images/ with /image/
      if(p.img.includes('/images/')) {
        p.img = p.img.replace(/\/images\//g, '/image/');
      }
      // Fix .jpg extension for coke (should be .png)
      if(p.id === 'p4' && p.img.includes('coke') && p.img.endsWith('.jpg')) {
        p.img = p.img.replace('.jpg', '.png');
      }
      if(!p.img.startsWith('/')){
        // Convert relative paths to absolute paths from root
        p.img = p.img.startsWith('./') ? '/' + p.img.substring(2) : '/' + p.img;
      }
    }
    return p;
  });
}

function ensureDefaults(){
  if(!load(STORAGE_KEYS.PRODUCTS)) {
    save(STORAGE_KEYS.PRODUCTS, DEFAULT_PRODUCTS);
  } else {
    // Always fix existing product image paths to ensure they're correct
    const existing = load(STORAGE_KEYS.PRODUCTS);
    const fixed = fixImagePaths(existing);
    // Also ensure default products exist with correct paths
    const defaultIds = DEFAULT_PRODUCTS.map(p => p.id);
    fixed.forEach(p => {
      const defaultProd = DEFAULT_PRODUCTS.find(dp => dp.id === p.id);
      if(defaultProd && p.img !== defaultProd.img) {
        p.img = defaultProd.img;
      }
    });
    save(STORAGE_KEYS.PRODUCTS, fixed);
  }
  if(!load(STORAGE_KEYS.CUSTOMERS)) save(STORAGE_KEYS.CUSTOMERS, []);
  if(!load(STORAGE_KEYS.ORDERS)) save(STORAGE_KEYS.ORDERS, []);
}

function getProducts(){ return load(STORAGE_KEYS.PRODUCTS) || [] }
function getCustomers(){ return load(STORAGE_KEYS.CUSTOMERS) || [] }
function getOrders(){ return load(STORAGE_KEYS.ORDERS) || [] }

function upsertProduct(prod){
  const items = getProducts();
  const existingIndex = items.findIndex(p => p.id === prod.id);
  if(existingIndex >= 0) items[existingIndex] = prod; else items.push(prod);
  save(STORAGE_KEYS.PRODUCTS, items);
}
function deleteProduct(id){
  const items = getProducts().filter(p => p.id !== id);
  save(STORAGE_KEYS.PRODUCTS, items);
}

function upsertCustomer(cust){
  const items = getCustomers();
  const existingIndex = items.findIndex(c => c.id === cust.id);
  if(existingIndex >= 0) items[existingIndex] = cust; else items.push(cust);
  save(STORAGE_KEYS.CUSTOMERS, items);
}
function deleteCustomer(id){
  const items = getCustomers().filter(c => c.id !== id);
  save(STORAGE_KEYS.CUSTOMERS, items);
}

function addOrder(order){
  const items = getOrders();
  items.unshift(order);
  save(STORAGE_KEYS.ORDERS, items);
}

function uid(prefix='id'){
  return prefix + Math.random().toString(36).slice(2,9);
}

ensureDefaults();
