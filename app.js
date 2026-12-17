const WHATSAPP = ""; // رقمك بصيغة 9647XXXXXXXXX حتى توصلك الطلبات
const $ = s => document.querySelector(s);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('sh_' + k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem('sh_' + k, JSON.stringify(v)) } catch { alert('ماكو مساحة خزن بالمتصفح') } };
let products = load('products', PRODUCTS), users = load('users', []), orders = load('orders', []),
    messages = load('messages', []), cart = load('cart', {}), me = load('me', null);
const persist = () => Object.entries({products, users, orders, messages, cart, me}).forEach(([k, v]) => save(k, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => Number(n).toLocaleString('en') + ' د.ع';
const src = p => p.image.startsWith('data:') ? p.image : 'images/' + p.image;
const pic = p => p.image ? `<img src="${esc(src(p))}" alt="${esc(p.name)}">` : '<div class="noimg">شهيرة</div>';
const card = p => `<article class="product"><a class="thumb" href="#/p/${p.id}">${pic(p)}</a><small>${esc(p.category)}</small>
  <h3><a href="#/p/${p.id}">${esc(p.name)}</a></h3><strong>${money(p.price)}</strong>
  ${p.stock > 0 ? `<button data-add="${p.id}">أضيفي للسلة</button>` : '<em>نفدت الكمية</em>'}</article>`;
const orderBox = (o, admin) => `<div class="card"><b>طلب #${o.id}</b> — ${esc(o.status)} — ${esc(o.created)}
  <p>${esc(o.name)} — ${esc(o.phone)} — ${esc(o.city)} — ${esc(o.address)} ${esc(o.note)}</p>
  <ul>${o.items.map(i => `<li>${esc(i.name)} × ${i.qty}</li>`).join('')}</ul><strong>${money(o.total)}</strong>
  ${admin && o.status !== 'ملغي' ? `<select data-status="${o.id}">${STATUSES.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select>` : ''}
  ${!admin && WHATSAPP ? `<a class="btn" target="_blank" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`طلب جديد من ${o.name} - ${o.phone}\n${o.city}، ${o.address}\n${o.note}\n${o.items.map(i => i.name + ' × ' + i.qty).join('\n')}\nالمجموع: ${money(o.total)}`)}">ارسلي الطلب بالواتساب</a>` : ''}</div>`;
const field = (n, ph, v = '', type = 'text', req = 'required') => `<input name="${n}" type="${type}" placeholder="${ph}" value="${esc(v)}" ${req}>`;
const cartRows = () => Object.entries(cart).map(([id, n]) => [products.find(p => p.id == id), n]).filter(r => r[0]);

const views = {
  '': (_, query) => {
    const cat = query.get('cat') || '', term = query.get('q') || '';
    const list = products.filter(p => (!cat || p.category === cat) && (p.name + p.brand + p.description).includes(term));
    const best = !cat && !term ? products.filter(p => p.featured).slice(0, 8) : [];
    return (best.length ? `<section class="hero"><div><h1>جمالك يكتمل بلمسة شهيرة</h1><p class="lead">مكياج وعطور وعناية مختارة.</p></div></section><h2>مختارات الأسبوع</h2><div class="grid">${best.map(card).join('')}</div>` : '') +
      `<h2>${esc(cat || 'كل المنتجات')}</h2><div class="grid">${list.map(card).join('') || '<p class="empty">ماكو منتجات بهالبحث.</p>'}</div>`;
  },
  p: id => { const p = products.find(x => x.id == id); if (!p) return '<p class="empty">المنتج غير موجود</p>';
    return `<section class="pdp"><div class="pdp-media">${pic(p)}</div><div><h1>${esc(p.name)}</h1><p>${esc(p.brand)} · ${esc(p.volume)} · المتوفر ${p.stock}</p>
      <p class="price">${money(p.price)}</p><p>${esc(p.description)}</p>${p.stock > 0 ? `<button data-add="${p.id}">أضيفي للسلة</button>` : 'نفدت الكمية'}</div></section>`; },
  cart: () => { const rows = cartRows(); if (!rows.length) return '<p class="empty">سلتك فارغة. <a href="#/">تسوقي هسه</a></p>';
    return rows.map(([p, n]) => `<div class="row"><b>${esc(p.name)}</b><span>${money(p.price * n)}</span><input type="number" min="0" max="${p.stock}" value="${n}" data-qty="${p.id}"></div>`).join('') +
      `<p class="total">المجموع: ${money(rows.reduce((s, [p, n]) => s + p.price * n, 0))}<small>بدون أجور التوصيل</small></p>` +
      (me ? `<form class="box wide" data-form="order">${field('name', 'الاسم الكامل', me.name)}${field('phone', 'رقم الهاتف')}
        <select name="city" required><option value="">المحافظة</option>${CITIES.map(c => `<option>${c}</option>`).join('')}</select>
        <textarea name="address" placeholder="العنوان" required></textarea>${field('note', 'ملاحظة (اختياري)', '', 'text', '')}<button>أكدي الطلب</button></form>`
        : '<p><a class="btn" href="#/login">سجّلي دخول حتى تكملين الطلب</a></p>'); },
  login: () => `<form class="box" data-form="login"><h1>تسجيل دخول</h1>${field('email', 'الإيميل', '', 'email')}${field('password', 'كلمة السر', '', 'password')}<button>دخول</button>
    <a href="#/register">حساب جديد</a><button type="button" class="ghost" data-demo>دخول كأدمن تجريبي</button></form>`,
  register: () => `<form class="box" data-form="register"><h1>حساب جديد</h1>${field('name', 'الاسم')}${field('email', 'الإيميل', '', 'email')}
    <input name="password" type="password" minlength="8" placeholder="كلمة السر (8 أحرف، تجريبية)" required><button>إنشاء الحساب</button></form>`,
  orders: () => me ? '<h1>طلباتي</h1>' + (orders.filter(o => o.user === me.email).map(o => orderBox(o)).join('') || '<p class="empty">ماكو طلبات بعد.</p>') : views.login(),
  admin: id => { if (!me?.admin) return views.login();
    const e = products.find(p => p.id == id) || {};
    return `<h1>لوحة التحكم</h1><div class="stats"><div>الطلبات<b>${orders.length}</b></div><div>المنتجات<b>${products.length}</b></div><div>الزبائن<b>${users.length}</b></div></div>
    <form class="box wide" data-form="product"><h2>${e.id ? 'تعديل منتج' : 'إضافة منتج'}</h2><input type="hidden" name="id" value="${e.id || ''}">
    ${field('name', 'اسم المنتج', e.name)}<select name="category">${CATS.map(c => `<option ${c.id === e.category ? 'selected' : ''}>${c.id}</option>`).join('')}</select>
    ${field('brand', 'الماركة', e.brand, 'text', '')}${field('volume', 'الحجم', e.volume, 'text', '')}${field('price', 'السعر', e.price, 'number', 'min="0" required')}${field('stock', 'الكمية', e.stock, 'number', 'min="0" required')}
    <textarea name="description" placeholder="الوصف">${esc(e.description)}</textarea><label><input type="checkbox" name="featured" ${e.featured ? 'checked' : ''}> ضمن المختارات</label>
    <input type="file" name="file" accept="image/*"><button>حفظ</button></form>
    ${products.map(p => `<div class="row"><b>${esc(p.name)}</b><span>${money(p.price)} · ${p.stock}</span><a href="#/admin/${p.id}">تعديل</a><button class="ghost" data-del="${p.id}">حذف</button></div>`).join('')}
    <h2>الطلبات</h2>${orders.map(o => orderBox(o, true)).join('')}
    <h2>الرسائل</h2>${messages.map(m => `<div class="card">${esc(m.name)} — ${esc(m.phone)}<p>${esc(m.body)}</p></div>`).join('')}`; },
  about: () => ABOUT,
  shipping: () => SHIPPING,
  contact: () => `<form class="box" data-form="contact"><h1>راسلي شهيرة</h1>${field('name', 'الاسم')}${field('phone', 'رقم الهاتف')}<textarea name="body" placeholder="رسالتك" required></textarea><button>أرسلي</button></form>`
};

function render() {
  const [path, qs] = location.hash.slice(2).split('?');
  const [page, id] = path.split('/');
  $('header').innerHTML = `<a class="logo" href="#/">شهيرة<span>SHAHIRA</span></a>
    <form class="search" data-form="search"><input name="q" placeholder="ابحثي..."><button>بحث</button></form>
    <nav><a href="#/cart">السلة (${Object.values(cart).reduce((a, b) => a + b, 0)})</a>
    ${me ? `<a href="#/${me.admin ? 'admin' : 'orders'}">${me.admin ? 'التحكم' : 'طلباتي'}</a><button class="ghost" data-logout>خروج</button>` : '<a href="#/login">دخول</a><a class="pill" href="#/register">حساب جديد</a>'}</nav>`;
  $('.cats-bar').innerHTML = CATS.map(c => `<a href="#/?cat=${encodeURIComponent(c.id)}">${c.id}</a>`).join('');
  $('main').innerHTML = (views[page || ''] || views[''])(id, new URLSearchParams(qs));
}
const done = hash => { persist(); if (hash && location.hash !== hash) location.hash = hash; else render(); };
const stockOf = id => products.find(p => p.id == id)?.stock || 0;
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const readImage = file => new Promise(ok => { const img = new Image(); img.onload = () => {
  const k = Math.min(1, 600 / img.width), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .8)); }; img.src = URL.createObjectURL(file); });

addEventListener('click', e => {
  const d = e.target.dataset;
  if (d.add) { cart[d.add] = Math.min((cart[d.add] || 0) + 1, stockOf(d.add)); done(); }
  else if (d.del && confirm('تحذف المنتج؟')) { products = products.filter(p => p.id != d.del); done(); }
  else if ('logout' in d) { me = null; done('#/'); }
  else if ('demo' in d) { me = {name: 'الإدارة', admin: true}; done('#/admin'); }
});
addEventListener('change', e => {
  const d = e.target.dataset;
  if (d.qty) { const n = Math.min(Math.floor(+e.target.value), stockOf(d.qty)); if (n > 0) cart[d.qty] = n; else delete cart[d.qty]; done(); }
  if (d.status) { orders.find(o => o.id == d.status).status = e.target.value; done(); }
});
addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target, type = form.dataset.form, f = Object.fromEntries(new FormData(form));
  if (type === 'search') return done('#/?q=' + encodeURIComponent(f.q));
  if (type === 'register' || type === 'login') {
    const email = f.email.trim().toLowerCase(), password = await sha(f.password);
    let u = users.find(x => x.email === email);
    if (type === 'register') { if (u) return alert('الإيميل مسجل'); users.push(u = {name: f.name, email, password}); }
    else if (!u || u.password !== password) return alert('الإيميل أو كلمة السر غلط');
    me = {name: u.name, email}; return done('#/');
  }
  if (type === 'contact') { messages.unshift(f); alert('انحفظت رسالتك (نسخة تجريبية)'); return done('#/'); }
  if (type === 'order') {
    const rows = cartRows();
    if (rows.some(([p, n]) => n > p.stock)) return alert('الكمية المتوفرة ما تكفي');
    rows.forEach(([p, n]) => p.stock -= n);
    orders.unshift({...f, id: Date.now() % 1000000, user: me.email, status: STATUSES[0], created: new Date().toLocaleString('en-GB'),
      items: rows.map(([p, n]) => ({name: p.name, qty: n})), total: rows.reduce((s, [p, n]) => s + p.price * n, 0)});
    cart = {}; return done('#/orders');
  }
  if (type === 'product') {
    const file = form.file.files[0];
    let p = products.find(x => x.id == f.id);
    const image = file ? await readImage(file) : p?.image || '';
    delete f.file;
    if (!p) products.unshift(p = {});
    Object.assign(p, f, {id: +f.id || Date.now(), price: +f.price, stock: +f.stock, featured: f.featured ? 1 : 0, image});
    return done('#/admin');
  }
});
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
render();
