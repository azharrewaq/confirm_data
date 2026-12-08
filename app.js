// ================= Ù…Ù†Ø·Ù‚ Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ (ÙˆØ§Ø¬Ù‡Ø© GitHub Pages) =================
const STATE = {
  token: localStorage.getItem('portal_token') || '',
  user: null,
  page: 'login'
};

// ================= Ø§Ø³ØªØ¯Ø¹Ø§Ø¡ ÙˆØ§Ø¬Ù‡Ø© Ø¨Ø±Ù…Ø¬Ø© Ø§Ù„ØªØ·Ø¨ÙŠÙ‚Ø§Øª =================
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
    showToast(err.message || 'Ø­Ø¯Ø« Ø®Ø·Ø£ ØºÙŠØ± Ù…ØªÙˆÙ‚Ø¹', 'error');
    if (err.code === 'AUTH' || err.code === 'FORBIDDEN' || err.code === 'INVALID_TOKEN') {
      logout();
    }
    throw err;
  } finally {
    setLoading(false);
  }
}
// ============== æÇÌåÇÊ ÇáãÓÊÎÏã ==============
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

// ============== ÊÓÌíá ÇáÏÎæá ==============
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

// ============== ÊÓÌíá ÇáÎÑæÌ ==============
function logout() {
  STATE.token = '';
  STATE.user = null;
  localStorage.removeItem('portal_token');
  document.body.classList.remove('admin-mode');
  renderPage('login');
}

// ============== ÊæÌíå ÇáÕİÍÇÊ ==============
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
    case 'dashboard': title.textContent = 'áæÍÉ ÇáÊÍßã'; html = dashboardScreen(); break;
    case 'search': title.textContent = 'ÇáÈÍË Úä ÈíÇäÇÊ'; html = searchScreen(); break;
    case 'requests': title.textContent = 'ØáÈÇÊí'; html = myRequestsScreen(); break;
    case 'notifications': title.textContent = 'ÇáÅÔÚÇÑÇÊ'; html = notificationsScreen(); break;
    case 'adminUsers': title.textContent = 'ÅÏÇÑÉ ÇáãÓÊÎÏãíä'; html = adminUsersScreen(); break;
    case 'adminRequests': title.textContent = 'ÅÏÇÑÉ ÇáØáÈÇÊ'; html = adminRequestsScreen(); break;
    case 'adminImport': title.textContent = 'ÊÍÏíË ÇáÈíÇäÇÊ (ÅßÓá)'; html = adminImportScreen(); break;
    case 'adminSettings': title.textContent = 'ÇáÅÚÏÇÏÇÊ'; html = adminSettingsScreen(); break;
    default: html = '<div class="card">ÇáÕİÍÉ ÛíÑ ãæÌæÏÉ</div>';
  }
  main.innerHTML = html;
  if (page !== 'login') setupPageScripts(page);
}
function navigate(page) {
  document.getElementById('sidebar').classList.remove('open');
  renderPage(page);
}

// ============== ÔÇÔÉ ÊÓÌíá ÇáÏÎæá ==============
function loginScreen() {
  return 
    <div class="login-box">
      <h2>ÊÓÌíá ÇáÏÎæá</h2>
      <form onsubmit="handleLogin(event)">
        <div class="form-group"><label>ÇÓã ÇáãÓÊÎÏã</label><input type="text" id="loginUser" placeholder="admin" required></div>
        <div class="form-group"><label>ßáãÉ ÇáãÑæÑ</label><input type="password" id="loginPass" placeholder="Admin@1234" required></div>
        <button type="submit" class="btn btn-primary" style="width:100%">ÏÎæá</button>
      </form>
      <p style="text-align:center; margin-top:16px; font-size:0.85rem; color:#666;">ÇáÅÕÏÇÑ  - </p>
    </div>
  ;
}

// ============== áæÍÉ ÇáÊÍßã ==============
async function dashboardScreen() {
  try {
    const stats = await api('apiAdminStats');
    return 
      <div class="stats-grid">
        <div class="stat-card"><div class="value"></div><div class="label">ÅÌãÇáí ÇáØáÈÇÊ</div></div>
        <div class="stat-card"><div class="value" style="color:#fbbc05"></div><div class="label">ØáÈÇÊ ŞíÏ ÇáÇäÊÙÇÑ</div></div>
        <div class="stat-card"><div class="value"></div><div class="label">ÅÌãÇáí ÇáãÓÊÎÏãíä</div></div>
        <div class="stat-card"><div class="value" style="color:#34a853"></div><div class="label">ØáÈÇÊ Çáíæã</div></div>
      </div>
      <div class="card"><h3>ãÑÍÈÇğ </h3><p>ÇÎÊÑ ÕİÍÉ ãä ÇáŞÇÆãÉ ÇáÌÇäÈíÉ ááÈÏÁ.</p></div>
    ;
  } catch(e){ return '<div class="card">ÊÚĞÑ ÊÍãíá ÇáÅÍÕÇÆíÇÊ</div>'; }
}

// ============== ÇáÈÍË ==============
async function searchScreen() {
  return <div class="card"><input type="text" id="searchInput" placeholder="ÇÈÍË ÈÑŞã ÇáØáÈ Ãæ ÇáäæÚ..." class="form-group" style="margin-bottom:12px;width:100%;padding:10px;"><button class="btn btn-primary" onclick="doSearch()">ÈÍË</button><div id="searchResults"></div></div>;
}
async function doSearch() {
  const q = document.getElementById('searchInput').value;
  if(!q) return showToast('ÃÏÎá ßáãÉ ÈÍË','error');
  try {
    const data = await api('apiSearch', { query: q });
    const items = (data.results||[]).map(r => <tr><td></td><td></td><td><span class="badge badge-"></span></td><td></td></tr>).join('');
    document.getElementById('searchResults').innerHTML = <table><thead><tr><th>ÇáÑŞã</th><th>ÇáäæÚ</th><th>ÇáÍÇáÉ</th><th>ÇáÊİÇÕíá</th></tr></thead><tbody></tbody></table>;
  } catch(e){ showToast('ÎØÃ İí ÇáÈÍË','error'); }
}

// ============== ØáÈÇÊí ==============
async function myRequestsScreen() {
  try {
    const data = await api('apiMyRequests');
    const rows = (data.requests||[]).map(r => <tr><td></td><td></td><td><span class="badge badge-"></span></td><td></td></tr>).join('');
    return <div class="card"><h3>ØáÈÇÊß</h3><div class="table-wrap"><table><thead><tr><th>ÑŞã ÇáØáÈ</th><th>ÇáäæÚ</th><th>ÇáÍÇáÉ</th><th>ÇáÊÇÑíÎ</th></tr></thead><tbody></tbody></table></div></div>;
  } catch(e){ return '<div class="card">ÊÚĞÑ ÊÍãíá ÇáØáÈÇÊ</div>'; }
}

// ============== ÇáÅÔÚÇÑÇÊ ==============
async function notificationsScreen() {
  try {
    const data = await api('apiNotifications');
    const rows = (data.notifications||[]).map(n => <tr><td></td><td></td><td></td></tr>).join('');
    return <div class="card"><h3>ÇáÅÔÚÇÑÇÊ</h3><div class="table-wrap"><table><thead><tr><th>ÇáÑÓÇáÉ</th><th>ÇáÊÇÑíÎ</th><th>ÇáÍÇáÉ</th></tr></thead><tbody></tbody></table></div></div>;
  } catch(e){ return '<div class="card">ÊÚĞÑ ÊÍãíá ÇáÅÔÚÇÑÇÊ</div>'; }
}

// ============== ÅÏÇÑÉ ÇáãÓÊÎÏãíä ==============
async function adminUsersScreen() {
  try {
    const data = await api('apiAdminUsers');
    const rows = (data.users||[]).map(u => <tr><td></td><td></td><td></td><td><span class="badge badge-"></span></td></tr>).join('');
    return <div class="card"><h3>ÇáãÓÊÎÏãæä</h3><div class="table-wrap"><table><thead><tr><th>ÇÓã ÇáãÓÊÎÏã</th><th>ÇáÏæÑ</th><th>ÇáÇÓã ÇáßÇãá</th><th>ÇáÍÇáÉ</th></tr></thead><tbody></tbody></table></div></div>;
  } catch(e){ return '<div class="card">ÊÚĞÑ ÊÍãíá ÇáãÓÊÎÏãíä</div>'; }
}

// ============== ÅÏÇÑÉ ÇáØáÈÇÊ ==============
async function adminRequestsScreen() {
  try {
    const data = await api('apiAdminRequests');
    const rows = (data.requests||[]).map(r => <tr><td></td><td></td><td><span class="badge badge-"></span></td><td></td><td></td><td><select onchange="updateRequestStatus('',this.value)"><option value="ŞíÏ ÇáÇäÊÙÇÑ" >ŞíÏ ÇáÇäÊÙÇÑ</option><option value="Êã ÇáãæÇİŞÉ" >Êã ÇáãæÇİŞÉ</option><option value="ãÑİæÖ" >ãÑİæÖ</option></select></td></tr>).join('');
    return <div class="card"><h3>ÅÏÇÑÉ ÇáØáÈÇÊ</h3><div class="table-wrap"><table><thead><tr><th>ÇáÑŞã</th><th>ÇáäæÚ</th><th>ÇáÍÇáÉ</th><th>ÇáÊÇÑíÎ</th><th>ÇáãÓÊÎÏã</th><th>ÅÌÑÇÁ</th></tr></thead><tbody></tbody></table></div></div>;
  } catch(e){ return '<div class="card">ÊÚĞÑ ÊÍãíá ÇáØáÈÇÊ</div>'; }
}
async function updateRequestStatus(id,status){ await api('apiUpdateRequestStatus',{id,status}); showToast('Êã ÇáÊÍÏíË','success'); renderPage('adminRequests'); }

// ============== ÇÓÊíÑÇÏ ÇáÈíÇäÇÊ ==============
function adminImportScreen(){
  return <div class="card"><h3>ÊÍÏíË ÇáÈíÇäÇÊ (ÅßÓá)</h3><p>ÇáÕíÛÉ ÇáãØáæÈÉ (JSON):</p><textarea id="importData" rows="5" style="width:100%;margin:10px 0;padding:10px;border:1px solid #ccc;border-radius:6px;" placeholder='[["REQ-001","äæÚ","ŞíÏ ÇáÇäÊÙÇÑ","ÇáÊÇÑíÎ","ÇáÊİÇÕíá","ÇáãÓÊÎÏã"]]'></textarea><button class="btn btn-success" onclick="doImport()">ÇÓÊíÑÇÏ</button></div>;
}
async function doImport(){
  try { const rows = JSON.parse(document.getElementById('importData').value); await api('apiImport',{rows}); showToast('Êã ÇáÇÓÊíÑÇÏ','success'); } catch(e){ showToast('ÕíÛÉ ÛíÑ ÕÇáÍÉ','error'); }
}

// ============== ÇáÅÚÏÇÏÇÊ ==============
async function adminSettingsScreen(){
  try { const data = await api('apiSettings'); return <div class="card"><h3>ÇáÅÚÏÇÏÇÊ</h3><div class="form-group"><label>ÇÓã ÇáÊØÈíŞ</label><input value="" disabled></div><p>ÇáÅÕÏÇÑ: </p></div>; }
  catch(e){ return '<div class="card">ÊÚĞÑ ÊÍãíá ÇáÅÚÏÇÏÇÊ</div>'; }
}
function setupPageScripts(page){}

// ============== ÇáÃÍÏÇË ==============
document.getElementById('menuToggle')?.addEventListener('click',()=>{document.getElementById('sidebar').classList.toggle('open');});

// ============== ÈÏÁ ÇáÊÔÛíá ==============
window.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('.sidebar li').forEach(li=>{li.addEventListener('click',()=>navigate(li.dataset.page));});
  renderPage(STATE.token?'dashboard':'login');
});
