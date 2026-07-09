/* ====== Annam Books Store — cart.js ====== */
const CART_KEY = 'annam_cart';

function getCart(){
  try{
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  }catch(e){ return []; }
}

function saveCart(cart){
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

function addToCart(book, qty=1){
  const cart = getCart();
  const existing = cart.find(i=> i.id === book.id);
  if(existing){
    existing.qty += qty;
  }else{
    cart.push({
      id: book.id, title: book.title, author: book.author,
      price: book.price, image: book.image, qty: qty
    });
  }
  saveCart(cart);
}

function removeFromCart(id){
  let cart = getCart().filter(i=> i.id !== id);
  saveCart(cart);
  if(document.querySelector('#cartContent')) renderCartPage();
}

function changeQty(id, delta){
  let cart = getCart();
  const item = cart.find(i=> i.id === id);
  if(!item) return;
  item.qty += delta;
  if(item.qty <= 0){
    cart = cart.filter(i=> i.id !== id);
  }
  saveCart(cart);
  if(document.querySelector('#cartContent')) renderCartPage();
}

function cartCount(){
  return getCart().reduce((sum,i)=> sum + i.qty, 0);
}

function cartTotal(){
  return getCart().reduce((sum,i)=> sum + (i.qty * i.price), 0);
}

function updateCartBadge(){
  document.querySelectorAll('.cart-count').forEach(el=>{
    el.textContent = cartCount();
  });
}

function attachAddToCartHandlers(scope){
  const root = scope || document;
  root.querySelectorAll('.add-cart-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id = parseInt(btn.dataset.id);
      const book = (SITE_DATA.books || []).find(b=> b.id === id);
      if(!book) return;
      addToCart(book, 1);
      btn.textContent = 'Added ✓';
      btn.classList.add('added');
      showToast(`"${book.title}" added to cart`);
      setTimeout(()=>{
        btn.textContent = 'Add to Cart';
        btn.classList.remove('added');
      }, 1400);
    });
  });
}

/* ---------- Render Cart Page (Amazon-style: items left, summary right) ---------- */
function renderCartPage(){
  const container = document.querySelector('#cartContent');
  const cart = getCart();

  if(cart.length === 0){
    container.innerHTML = `
      <div class="empty-cart reveal in-view">
        <div class="icon">🛒</div>
        <h3>Your cart is empty</h3>
        <p>Looks like you haven't added any books yet.</p>
        <a class="btn" href="books.html">Browse Books</a>
      </div>`;
    return;
  }

  const itemsHTML = cart.map(item => `
    <div class="cart-row" data-id="${item.id}">
      <img src="${item.image}" alt="${item.title}">
      <div class="cart-row-info">
        <h4>${item.title}</h4>
        <div class="author">by ${item.author}</div>
        <div class="qty-control">
          <button class="qty-minus" data-id="${item.id}">−</button>
          <span>${item.qty}</span>
          <button class="qty-plus" data-id="${item.id}">+</button>
        </div>
        <span class="remove-link" data-id="${item.id}">🗑️Remove</span>
      </div>
      <div class="cart-row-price">₹${item.price * item.qty}</div>
    </div>
  `).join('');

  const subtotal = cartTotal();
  const delivery = subtotal > 499 ? 0 : 49;
  const total = subtotal + delivery;

  container.innerHTML = `
    <div class="cart-layout">
      <div class="cart-items reveal in-view">${itemsHTML}</div>
      <div class="cart-summary reveal in-view">
        <h3>Order Summary</h3>
        <div class="summary-row"><span>Items (${cartCount()})</span><span>₹${subtotal}</span></div>
        <div class="summary-row"><span>Delivery</span><span>${delivery === 0 ? 'FREE' : '₹'+delivery}</span></div>
        <div class="summary-row total"><span>Total</span><span>₹${total}</span></div>
        <button class="btn" style="width:100%;margin-top:16px;" id="checkoutBtn">Proceed to Checkout</button>
        <a href="books.html" class="btn btn-outline" style="width:100%;margin-top:10px; text-align:center;">Continue Shopping</a>
      </div>
    </div>
  `;

  container.querySelectorAll('.qty-plus').forEach(b=> b.addEventListener('click', ()=> changeQty(parseInt(b.dataset.id), 1)));
  container.querySelectorAll('.qty-minus').forEach(b=> b.addEventListener('click', ()=> changeQty(parseInt(b.dataset.id), -1)));
  container.querySelectorAll('.remove-link').forEach(b=> b.addEventListener('click', ()=> removeFromCart(parseInt(b.dataset.id))));
  const checkoutBtn = document.querySelector('#checkoutBtn');
  if(checkoutBtn){
    checkoutBtn.addEventListener('click', ()=>{
      showToast('Thank you! Your order has been placed.');
      saveCart([]);
      setTimeout(renderCartPage, 800);
    });
  }
}

/* ---------- Toast ---------- */
function showToast(msg){
  let toast = document.querySelector('.toast');
  if(!toast){
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(()=> toast.classList.remove('show'), 2600);
}
