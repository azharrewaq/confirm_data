// ================= منطق التطبيق (واجهة GitHub Pages) =================
const STATE = {
  token: localStorage.getItem('portal_token') || '',
  user: null,
  page: 'login'
};

// ================= استدعاء واجهة برمجة التطبيقات =================
async function api(action, params = {}) {
  setLoading(true);
  try {
    const url = CONFIG.API_URL + '?action=' + encodeURIComponent(action) +
      '&token=' + encodeURIComponent(STATE.token);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(params)
    });
    const json = await res.json();
    if (json.error) throw json;
    return json;
  } catch (err) {
    showToast(err.message || 'حدث خطأ غير متوقع', 'error');
    if (err.code === 'AUTH' || err.code === 'FORBIDDEN' || err.code === 'INVALID_TOKEN') {
      logout();
    }
    throw err;
  } finally {
    setLoading(false);
  }
}

// ============== واجهات المستخدم ==============
function setLoading(show) {
  document.getElementById('loader').style.display = show ? 'flex' : 'none';
}
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = type ? 'toast ' + type : 'toast';
  t.style.display = 'block';
  setTimeout(() => t.style.display = 'none', 3500);
}

// ============== تسجيل الدخول ==============
async function handleLogin(e) {
  e.preventDefault();
  const user = document.getElementById('loginUser').value;
  const pass = document.getElementById('loginPass').value;
  try {
    const data = await api('apiLogin', { username: user, password: pass });
    STATE.token = data.token;
    STATE.user = data.user;
    localStorage.setItem('portal_token', STATE.token);
    document.body.classList.add('admin-mode');
    renderPage('dashboard');
  } catch (err) { }
}

// ============== تسجيل الخروج ==============
function logout() {
  STATE.token = '';
  STATE.user = null;
  localStorage.removeItem('portal_token');
  document.body.classList.remove('admin-mode');
  renderPage('login');
}

// ============== توجيه الصفحات ==============
function renderPage(page) {
  STATE.page = page;
  const main = document.getElementById('app');
  const title = document.getElementById('pageTitle');
  const sidebarLinks = document.querySelectorAll('.sidebar li');
  sidebarLinks.forEach(li => li.classList.remove('active'));
  const linkMap = { dashboard:'#navDashboard', search:'#navSearch', requests:'#navRequests', notifications:'#navNotifications', adminUsers:'#navAdminUsers', adminRequests:'#navAdminRequests', adminImport:'#navAdminImport', adminSettings:'#navAdminSettings' };
  if (linkMap[page]) document.querySelector(linkMap[page]).classList.add('active');
  let html = '';
  switch (page) {
    case 'login': html = loginScreen(); break;
    case 'dashboard': title.textContent = 'لوحة التحكم'; html = dashboardScreen(); break;
    case 'search': title.textContent = 'البحث عن بيانات'; html = searchScreen(); break;
    case 'requests': title.textContent = 'طلباتي'; html = myRequestsScreen(); break;
    case 'notifications': title.textContent = 'الإشعارات'; html = notificationsScreen(); break;
    case 'adminUsers': title.textContent = 'إدارة المستخدمين'; html = adminUsersScreen(); break;
    case 'adminRequests': title.textContent = 'إدارة الطلبات'; html = adminRequestsScreen(); break;
    case 'adminImport': title.textContent = 'تحديث البيانات (إكسل)'; html = adminImportScreen(); break;
    case 'adminSettings': title.textContent = 'الإعدادات'; html = adminSettingsScreen(); break;
    default: html = '<div class="card">الصفحة غير موجودة</div>';
  }
  main.innerHTML = html;
  if (page !== 'login') setupPageScripts(page);
}
function navigate(page) {
  document.getElementById('sidebar').classList.remove('open');
  renderPage(page);
}

// ============== شاشة تسجيل الدخول ==============
function loginScreen() {
  return `
    <div class="login-box">
      <h2>تسجيل الدخول</h2>
      <form onsubmit="handleLogin(event)">
        <div class="form-group"><label>اسم المستخدم</label><input type="text" id="loginUser" placeholder="admin" required></div>
        <div class="form-group"><label>كلمة المرور</label><input type="password" id="loginPass" placeholder="Admin@1234" required></div>
        <button type="submit" class="btn btn-primary" style="width:100%">دخول</button>
      </form>
      <p style="text-align:center; margin-top:16px; font-size:0.85rem; color:#666;">الإصدار ${CONFIG.VERSION} - ${CONFIG.APP_ORG}</p>
    </div>
  `;
}

// ============== لوحة التحكم ==============
async function dashboardScreen() {
  try {
    const stats = await api('apiAdminStats');
    return `
      <div class="stats-grid">
        <div class="stat-card"><div class="value">${stats.totalRequests||0}</div><div class="label">إجمالي الطلبات</div></div>
        <div class="stat-card"><div class="value" style="color:#fbbc05">${stats.pendingRequests||0}</div><div class="label">طلبات قيد الانتظار</div></div>
        <div class="stat-card"><div class="value">${stats.totalUsers||0}</div><div class="label">إجمالي المستخدمين</div></div>
        <div class="stat-card"><div class="value" style="color:#34a853">${stats.todayRequests||0}</div><div class="label">طلبات اليوم</div></div>
      </div>
      <div class="card"><h3>مرحباً ${STATE.user.name||STATE.user.username}</h3><p>اختر صفحة من القائمة الجانبية للبدء.</p></div>
    `;
  } catch(e){ return '<div class="card">تعذر تحميل الإحصائيات</div>'; }
}

// ============== البحث ==============
async function searchScreen() {
  return `<div class="card"><input type="text" id="searchInput" placeholder="ابحث برقم الطلب أو النوع..." class="form-group" style="margin-bottom:12px;width:100%;padding:10px;"><button class="btn btn-primary" onclick="doSearch()">بحث</button><div id="searchResults"></div></div>`;
}
async function doSearch() {
  const q = document.getElementById('searchInput').value;
  if(!q) return showToast('أدخل كلمة بحث','error');
  try {
    const data = await api('apiSearch', { query: q });
    const items = (data.results||[]).map(r => `<tr><td>${r.id||'-'}</td><td>${r.type||'-'}</td><td><span class="badge badge-${r.status.includes('pending')?'pending':r.status.includes('approve')?'approved':'rejected'}">${r.status}</span></td><td>${r.details||'-'}</td></tr>`).join('');
    document.getElementById('searchResults').innerHTML = `<table><thead><tr><th>الرقم</th><th>النوع</th><th>الحالة</th><th>التفاصيل</th></tr></thead><tbody>${items}</tbody></table>`;
  } catch(e){ showToast('خطأ في البحث','error'); }
}

// ============== طلباتي ==============
async function myRequestsScreen() {
  try {
    const data = await api('apiMyRequests');
    const rows = (data.requests||[]).map(r => `<tr><td>${r.id}</td><td>${r.type}</td><td><span class="badge badge-${r.status.includes('pending')?'pending':r.status.includes('approve')?'approved':'rejected'}">${r.status}</span></td><td>${r.date||'-'}</td></tr>`).join('');
    return `<div class="card"><h3>طلباتك</h3><div class="table-wrap"><table><thead><tr><th>رقم الطلب</th><th>النوع</th><th>الحالة</th><th>التاريخ</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  } catch(e){ return '<div class="card">تعذر تحميل الطلبات</div>'; }
}

// ============== الإشعارات ==============
async function notificationsScreen() {
  try {
    const data = await api('apiNotifications');
    const rows = (data.notifications||[]).map(n => `<tr><td>${n.message}</td><td>${n.date||'-'}</td><td>${n.read==='true'?'مقرؤ':'غير مقروء'}</td></tr>`).join('');
    return `<div class="card"><h3>الإشعارات</h3><div class="table-wrap"><table><thead><tr><th>الرسالة</th><th>التاريخ</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  } catch(e){ return '<div class="card">تعذر تحميل الإشعارات</div>'; }
}

// ============== إدارة المستخدمين ==============
async function adminUsersScreen() {
  try {
    const data = await api('apiAdminUsers');
    const rows = (data.users||[]).map(u => `<tr><td>${u.username}</td><td>${u.role}</td><td>${u.name}</td><td><span class="badge badge-${u.status==='فعال'?'approved':'rejected'}">${u.status}</span></td></tr>`).join('');
    return `<div class="card"><h3>المستخدمون</h3><div class="table-wrap"><table><thead><tr><th>اسم المستخدم</th><th>الدور</th><th>الاسم الكامل</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  } catch(e){ return '<div class="card">تعذر تحميل المستخدمين</div>'; }
}

// ============== إدارة الطلبات ==============
async function adminRequestsScreen() {
  try {
    const data = await api('apiAdminRequests');
    const rows = (data.requests||[]).map(r => `<tr><td>${r.id}</td><td>${r.type}</td><td><span class="badge badge-${r.status.includes('pending')?'pending':r.status.includes('approve')?'approved':'rejected'}">${r.status}</span></td><td>${r.date||'-'}</td><td>${r.user||'-'}</td><td><select onchange="updateRequestStatus('${r.id}',this.value)"><option value="قيد الانتظار" ${r.status==='قيد الانتظار'?'selected':''}>قيد الانتظار</option><option value="تم الموافقة" ${r.status==='تم الموافقة'?'selected':''}>تم الموافقة</option><option value="مرفوض" ${r.status==='مرفوض'?'selected':''}>مرفوض</option></select></td></tr>`).join('');
    return `<div class="card"><h3>إدارة الطلبات</h3><div class="table-wrap"><table><thead><tr><th>الرقم</th><th>النوع</th><th>الحالة</th><th>التاريخ</th><th>المستخدم</th><th>إجراء</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  } catch(e){ return '<div class="card">تعذر تحميل الطلبات</div>'; }
}
async function updateRequestStatus(id,status){ await api('apiUpdateRequestStatus',{id,status}); showToast('تم التحديث','success'); renderPage('adminRequests'); }

// ============== استيراد البيانات ==============
function adminImportScreen(){
  return `<div class="card"><h3>تحديث البيانات (إكسل)</h3><p>الصيغة المطلوبة (JSON):</p><textarea id="importData" rows="5" style="width:100%;margin:10px 0;padding:10px;border:1px solid #ccc;border-radius:6px;" placeholder='[["REQ-001","نوع","قيد الانتظار","التاريخ","التفاصيل","المستخدم"]]'></textarea><button class="btn btn-success" onclick="doImport()">استيراد</button></div>`;
}
async function doImport(){
  try { const rows = JSON.parse(document.getElementById('importData').value); await api('apiImport',{rows}); showToast('تم الاستيراد','success'); } catch(e){ showToast('صيغة غير صالحة','error'); }
}

// ============== الإعدادات ==============
async function adminSettingsScreen(){
  try { const data = await api('apiSettings'); return `<div class="card"><h3>الإعدادات</h3><div class="form-group"><label>اسم التطبيق</label><input value="${data.appName||CONFIG.APP_NAME}" disabled></div><p>الإصدار: ${CONFIG.VERSION}</p></div>`; }
  catch(e){ return '<div class="card">تعذر تحميل الإعدادات</div>'; }
}
function setupPageScripts(page){}

// ============== الأحداث ==============
document.getElementById('menuToggle')?.addEventListener('click',()=>{document.getElementById('sidebar').classList.toggle('open');});

// ============== بدء التشغيل ==============
window.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('.sidebar li').forEach(li=>{li.addEventListener('click',()=>navigate(li.dataset.page));});
  renderPage(STATE.token?'dashboard':'login');
});