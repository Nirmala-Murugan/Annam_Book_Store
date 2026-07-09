/* ====== Annam Books Store — main.js ====== */

const DATA_URL = (function(){
  // works whether page is in root folder
  return 'js/data.json';
})();

let SITE_DATA = { banner: [], books: [] };

async function loadData(){
  try{
    const res = await fetch(DATA_URL);
    SITE_DATA = await res.json();
  }catch(e){
    console.error('Could not load data.json', e);
  }
  return SITE_DATA;
}

/* ---------- Mobile nav ---------- */
function initNav(){
  const burger = document.querySelector('.hamburger');
  const links = document.querySelector('.nav-links');
  if(!burger || !links) return;
  burger.addEventListener('click', ()=>{
    links.classList.toggle('open');
  });
  links.querySelectorAll('a').forEach(a=>{
    a.addEventListener('click', ()=> links.classList.remove('open'));
  });

  // mark active link
  const current = location.pathname.split('/').pop() || 'index.html';
  links.querySelectorAll('a').forEach(a=>{
    const href = a.getAttribute('href');
    if(href === current) a.classList.add('active');
  });
}

/* ---------- Reveal on scroll ---------- */
function initReveal(){
  const items = document.querySelectorAll('.reveal');
  if(!('IntersectionObserver' in window)){
    items.forEach(i=>i.classList.add('in-view'));
    return;
  }
  const obs = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('in-view');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold:0.15 });
  items.forEach(i=>obs.observe(i));
}

/* ---------- Banner Slider (infinite loop + dots) ---------- */
function initSlider(slides){
  const wrap = document.querySelector('.slider');
  if(!wrap || !slides || !slides.length) return;

  wrap.innerHTML = '';
  slides.forEach((s,i)=>{
    const slide = document.createElement('div');
    slide.className = 'slide' + (i===0 ? ' active':'');
    slide.style.backgroundImage = `url('${s.image}')`;
    slide.innerHTML = `<div class="slide-overlay"><h2>${s.title}</h2><p>${s.subtitle}</p></div>`;
    wrap.appendChild(slide);
  });

  const prevBtn = document.createElement('button');
  prevBtn.className = 'slider-arrow prev';
  prevBtn.innerHTML = '&#10094;';
  prevBtn.setAttribute('aria-label','Previous slide');
  const nextBtn = document.createElement('button');
  nextBtn.className = 'slider-arrow next';
  nextBtn.innerHTML = '&#10095;';
  nextBtn.setAttribute('aria-label','Next slide');
  wrap.appendChild(prevBtn);
  wrap.appendChild(nextBtn);

  const dotsWrap = document.createElement('div');
  dotsWrap.className = 'slider-dots';
  slides.forEach((_,i)=>{
    const dot = document.createElement('span');
    dot.className = 'dot' + (i===0 ? ' active':'');
    dot.dataset.index = i;
    dotsWrap.appendChild(dot);
  });
  wrap.appendChild(dotsWrap);

  let current = 0;
  const slideEls = wrap.querySelectorAll('.slide');
  const dotEls = dotsWrap.querySelectorAll('.dot');

  function goTo(index){
    // loop around — repeats from the start once it reaches the end
    current = (index + slideEls.length) % slideEls.length;
    slideEls.forEach((s,i)=> s.classList.toggle('active', i===current));
    dotEls.forEach((d,i)=> d.classList.toggle('active', i===current));
  }

  nextBtn.addEventListener('click', ()=> goTo(current+1));
  prevBtn.addEventListener('click', ()=> goTo(current-1));
  dotEls.forEach(d=> d.addEventListener('click', ()=> goTo(parseInt(d.dataset.index))));

  let timer = setInterval(()=> goTo(current+1), 4500);
  wrap.addEventListener('mouseenter', ()=> clearInterval(timer));
  wrap.addEventListener('mouseleave', ()=> timer = setInterval(()=> goTo(current+1), 4500));
}

/* ---------- Book grid rendering ---------- */
function bookCardHTML(book){
  return `
  <div class="book-card reveal" data-category="${book.category}">
    <div class="book-cover-wrap">
      <span class="book-category-tag">${book.category}</span>
      <img src="${book.image}" alt="${book.title} cover" loading="lazy">
    </div>
    <div class="book-info">
      <h3>${book.title}</h3>
      <div class="book-author">by ${book.author}</div>
      <p class="book-desc">${book.description}</p>
      <div class="book-bottom">
        <span class="book-price">₹${book.price}</span>
        <button class="add-cart-btn" data-id="${book.id}">Add to Cart</button>
      </div>
    </div>
  </div>`;
}

function renderBooks(containerSelector, books, limit){
  const container = document.querySelector(containerSelector);
  if(!container) return;
  const list = limit ? books.slice(0, limit) : books;
  container.innerHTML = list.map(bookCardHTML).join('');
  initReveal();
  attachAddToCartHandlers(container);
}

function sortBooks(list, sortVal){
  const sorted = [...list];
  if(sortVal === 'price-asc') sorted.sort((a,b)=> a.price - b.price);
  else if(sortVal === 'price-desc') sorted.sort((a,b)=> b.price - a.price);
  return sorted;
}

function initFilters(books){
  const filterBar = document.querySelector('.filter-bar');
  const sortBar = document.querySelector('.sort-bar');
  const grid = document.querySelector('#bookGrid');
  if(!filterBar || !grid) return;

  const categories = ['All', ...new Set(books.map(b=>b.category))];
  filterBar.innerHTML = categories.map((c,i)=>
    `<button class="filter-chip ${i===0?'active':''}" data-cat="${c}">${c}</button>`
  ).join('');

  if(sortBar){
    sortBar.innerHTML = `
      <label for="sortSelect">Sort by:</label>
      <select id="sortSelect">
        <option value="default">Featured</option>
        <option value="price-asc">Price: Low to High</option>
        <option value="price-desc">Price: High to Low</option>
      </select>`;
  }

  function applyFiltersAndSort(){
    const activeChip = filterBar.querySelector('.filter-chip.active');
    const cat = activeChip ? activeChip.dataset.cat : 'All';
    let filtered = cat === 'All' ? books : books.filter(b=>b.category===cat);
    const sortVal = sortBar ? document.querySelector('#sortSelect').value : 'default';
    filtered = sortBooks(filtered, sortVal);
    renderBooks('#bookGrid', filtered);
  }
  filterBar.querySelectorAll('.filter-chip').forEach(chip=>{
    chip.addEventListener('click', ()=>{
      filterBar.querySelectorAll('.filter-chip').forEach(c=>c.classList.remove('active'));
      chip.classList.add('active');
      chip.classList.add('active');
      applyFiltersAndSort();
    });
  });

  if(sortBar){
    document.querySelector('#sortSelect').addEventListener('change', applyFiltersAndSort);
  }
}


/* ---------- Init per-page ---------- */
document.addEventListener('DOMContentLoaded', async ()=>{
  initNav();
  await loadData();

  initSlider(SITE_DATA.banner);

  if(document.querySelector('#featuredGrid')){
    renderBooks('#featuredGrid', SITE_DATA.books, 6);
  }
  if(document.querySelector('#bookGrid')){
    renderBooks('#bookGrid', SITE_DATA.books);
    initFilters(SITE_DATA.books);
  }

  initReveal();
  updateCartBadge();

  if(document.querySelector('#cartContent')){
    renderCartPage();
  }

  const form = document.querySelector('#contactForm');
  if(form){
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      showToast('Message sent! We will get back to you soon.');
      form.reset();
    });
  }
});
