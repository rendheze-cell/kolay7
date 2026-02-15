// Kolay Sistem sidebarı Hesabım açıkken ve sayfa yenilendiğinde gizli kalmalı
window.addEventListener('DOMContentLoaded', function() {
    var kolaySistemSidebar = document.getElementById('kolaySistemSidebar');
    var hesabimSection = document.getElementById('hesabimSection');
    // Hesabım açıkken sidebar gizli, kapalıysa görünür
    if (hesabimSection && hesabimSection.style.display === 'block') {
        if (kolaySistemSidebar) kolaySistemSidebar.style.display = 'none';
        localStorage.setItem('kolaySistemSidebarHidden', 'true');
    } else {
        if (kolaySistemSidebar && localStorage.getItem('kolaySistemSidebarHidden') !== 'true') {
            kolaySistemSidebar.style.display = '';
        }
    }
});

// Kullanıcı Ekle formunda admin ve şifre varsayılan değerleri olmamalı
window.addEventListener('DOMContentLoaded', function() {
    var userAddForm = document.getElementById('userAddForm');
    if (userAddForm) {
        userAddForm.userName.value = '';
        userAddForm.userPassword.value = '';
    }
});

// Kullanıcı Ekle'ye tıklayınca veya sayfa yenileyince başka sayfaya yönlendirme olmamalı
window.addEventListener('DOMContentLoaded', function() {
    var userAddForm = document.getElementById('userAddForm');
    var userListBody = document.getElementById('userListBody');
    if (userAddForm) {
        userAddForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const user = {
                name: userAddForm.userName.value,
                password: userAddForm.userPassword.value,
                role: userAddForm.userRole.value,
                phone: userAddForm.userPhone.value,
                dealer: userAddForm.userDealer.value
            };
            if (!user.name || !user.password || !user.role) {
                alert('Zorunlu alanları doldurun!');
                return;
            }
            userList.push(user);
            renderUserList();
            userAddForm.reset();
            alert('Kullanıcı başarıyla eklendi!');
        });
    }
    function renderUserList() {
        if (!userListBody) return;
        userListBody.innerHTML = '';
        userList.forEach((user, idx) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${user.name}</td>
                <td>${user.role}</td>
                <td>${user.phone || ''}</td>
                <td>${user.dealer || ''}</td>
                <td>
                    <button class="btn-edit" title="Düzenle">✏️</button>
                    <button class="btn-delete" title="Sil" onclick="deleteUser(${idx})">🗑️</button>
                </td>
            `;
            userListBody.appendChild(tr);
        });
    }
    window.deleteUser = function(idx) {
        userList.splice(idx, 1);
        renderUserList();
    };
    renderUserList();
});

// Ana sayfa için JavaScript - Clean Version

console.log('✅ main-script.js yüklendi');

// ============================================
// WEBSOCKET AYARLARI
// ============================================

let wsClient = null;
let wsConnected = false;

// API sunucusu URL'sini dinamik olarak belirle
function getApiBaseUrl() {
    // Eğer localhost'ta ise local API'yi kullan
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return 'http://localhost:8888/api';
    }
    
    // ngrok veya external access'te, aynı host üzerinden API'yi kullan
    // ngrok port 8888'i expose ediyor, bu yüzden aynı URL üzerinden /api erişilebilir
    return `${window.location.protocol}//${window.location.host}/api`;
}

// Dinamik tarih seçenekleri oluştur (bugünden itibaren 7 gün)
function populateDateFilter() {
    const dateFilter = document.getElementById('dateFilter');
    if (!dateFilter) return;
    
    const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const today = new Date();
    
    // İlk seçenek "Tüm Liste" olarak kalsın
    dateFilter.innerHTML = '<option value="">Tarih - Tüm Liste</option>';
    
    // 7 günlük seçenekler ekle
    for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const dayName = dayNames[date.getDay()];
        
        const dateValue = `${year}-${month}-${day}`;
        const dateLabel = `${day}-${month}-${year} ( ${dayName} )`;
        
        const option = document.createElement('option');
        option.value = dateValue;
        option.textContent = dateLabel;
        dateFilter.appendChild(option);
    }
    
    console.log('📅 Dinamik tarih filtresi oluşturuldu (7 gün)');
}

async function initializeWebSocket() {
    try {
        const apiBaseUrl = getApiBaseUrl();
        console.log('🌐 API Base URL:', apiBaseUrl);
        
        console.log('🔌 WebSocket başlatılıyor...');
        
        // Dinamik tarih filtresini oluştur
        populateDateFilter();
        
        // API sunucusunun çalışıp çalışmadığını kontrol et
        try {
            const response = await fetch(`${apiBaseUrl}/health`);
            const data = await response.json();
            console.log('✅ Web Socket Data Server bağlı:', data);
        } catch (e) {
            console.warn('⚠️ WS sunucusu başında bağlantı yok, HTTP API kullanılacak');
        }
        
        // Sayfa load'da son aktif durumu yükle (localStorage'dan)
        const lastSidebarPage = localStorage.getItem('lastActiveSidebarPage');
        const lastSidebarText = localStorage.getItem('lastActiveSidebarText');
        const lastActiveTab = localStorage.getItem('lastActiveTab');
        
        if (lastSidebarPage) {
            // Sidebar sayfası açıktı, onu yükle
            console.log('🎬 Sayfa load - Son aktif sidebar sayfası:', lastSidebarPage);
            // Sidebar nav-item'ı aktif yap
            const navItems = document.querySelectorAll('.nav-item[data-target]');
            navItems.forEach(item => {
                if (item.getAttribute('data-target') === lastSidebarPage) {
                    item.classList.add('active');
                } else {
                    item.classList.remove('active');
                }
            });
            // Sidebar sayfasını göster
            handleSidebarMenuClick(lastSidebarPage, lastSidebarText || '');
        } else {
            // Sport tab açıktı veya varsayılan
            const tabToSelect = lastActiveTab || 'CANLI BAHİS';
            console.log('🎬 Sayfa load - Son aktif sekme:', tabToSelect);
            selectSportTab(null, tabToSelect);
        }
        
        // Periyodik olarak verileri güncelle
        setInterval(fetchAllMatches, 10000); // 10 saniyede bir
        
    } catch (error) {
        console.warn('WebSocket başlatma hatası, HTTP API kullanılacak:', error);
    }
}

async function fetchAllMatches() {
    try {
        const apiBaseUrl = getApiBaseUrl();
        const response = await fetch(`${apiBaseUrl}/all-matches`);
        const data = await response.json();
        
        if (data.status === 'success') {
            // API'den gelen verileri al
            const newLiveMatches = data.live_matches || [];
            const newPreMatches = data.pre_matches || [];
            
            // Sadece yeni veri varsa güncelle, yoksa mevcut veriyi koru
            if (newLiveMatches.length > 0) {
                liveMatchesData = newLiveMatches;
                console.debug('📭 Canlı maçlar güncellendi:', liveMatchesData.length);
            } else {
                console.debug('⚠️ API boş canlı maç döndü, mevcut veriler korunuyor:', liveMatchesData.length);
            }
            
            if (newPreMatches.length > 0) {
                preMatchesData = newPreMatches;
                console.debug('📭 Pre-match maçlar güncellendi:', preMatchesData.length);
            } else {
                console.debug('⚠️ API boş pre-match döndü, mevcut veriler korunuyor:', preMatchesData.length);
            }
            
            // Oran değişikliklerini detektle ve animasyon yap
            for (const match of liveMatchesData) {
                triggerOddChangeAnimation(match);
                // Yeni oranları store et
                if (!previousOdds[match.id]) previousOdds[match.id] = {};
                Object.assign(previousOdds[match.id], match.odds);
            }
            
            // Ekranda görüntüleniyorsa güncelle
            const liveSection = document.getElementById('liveMatchesSection');
            if (liveSection && liveSection.style.display !== 'none') {
                displayLiveMatches();
            }
            
            const matchesSection = document.querySelector('.matches-section');
            if (matchesSection && matchesSection.style.display !== 'none') {
                displayPreMatches();
            }
        }
    } catch (error) {
        console.debug('fetchAllMatches hatası (normal):', error.message);
        // Hata durumunda mevcut veriler korunur, hiçbir şey değişmez
    }
}

// Oran değişiklikleri için animasyon
function triggerOddChangeAnimation(match) {
    if (!match.odds || !previousOdds[match.id]) {
        return;
    }
    
    for (const [oddKey, newValue] of Object.entries(match.odds)) {
        const oldValue = previousOdds[match.id][oddKey];
        
        // Oran değişmişse animasyon yap
        if (oldValue !== undefined && oldValue !== newValue) {
            const oddElements = document.querySelectorAll(`[data-match-id="${match.id}"][data-odd-key="${oddKey}"]`);
            oddElements.forEach(el => {
                if (newValue > oldValue) {
                    // Oran yükseldi - yeşil
                    el.classList.remove('odd-decreased');
                    el.classList.add('odd-increased');
                } else if (newValue < oldValue) {
                    // Oran düştü - kırmızı
                    el.classList.remove('odd-increased');
                    el.classList.add('odd-decreased');
                }
                
                // 2 saniye sonra animasyon class'ını kaldır
                setTimeout(() => {
                    el.classList.remove('odd-increased', 'odd-decreased');
                }, 2000);
            });
        }
    }
}

// ============================================
// GLOBAL DEĞİŞKENLER
// ============================================

let liveMatchesData = [];
let preMatchesData = []; // Ön bahis maçları
let previousOdds = {}; // Önceki oranları tutmak için { matchId: { oddKey: oddValue } }
let currentSelectedMatch = null;
let currentBets = []; // Aktif kupondaki bahisler
let betCounter = 1;
let favoriteMatches = JSON.parse(localStorage.getItem('favoriteMatches') || '[]'); // Favori maçlar
let searchQuery = ''; // Arama sorgusu
let allMatchesExpanded = false; // Tüm maçlar açık mı?
let openOddsMatches = []; // Oranları açık olan maçların ID'leri

// Kupon verileri (Farklı günlere yayılmış) - Template
let couponsData = [
    { kod: '12345', webId: 'W001', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '10-02-2026 16:30', macSayisi: 5, yatirilan: 100, oran: 15.5, kazanc: 1550, durum: 'kazanan', tip: 'normal' },
    { kod: '12346', webId: 'W002', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '10-02-2026 14:00', macSayisi: 3, yatirilan: 50, oran: 5.2, kazanc: 0, durum: 'kaybeden', tip: 'canli' },
    { kod: '12347', webId: 'W003', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '09-02-2026 18:15', macSayisi: 8, yatirilan: 200, oran: 45.8, kazanc: 9160, durum: 'kazanan', tip: 'kombine' },
    { kod: '12348', webId: 'W004', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '10-02-2026 18:30', macSayisi: 4, yatirilan: 75, oran: 8.4, kazanc: 0, durum: 'devam', tip: 'canli' },
    { kod: '12349', webId: 'W005', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '08-02-2026 12:00', macSayisi: 6, yatirilan: 150, oran: 22.3, kazanc: 0, durum: 'kaybeden', tip: 'normal' },
    { kod: '12350', webId: 'W006', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '09-02-2026 16:45', macSayisi: 7, yatirilan: 120, oran: 18.9, kazanc: 0, durum: 'devam', tip: 'kombine' },
    { kod: '12351', webId: 'W007', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '07-02-2026 14:20', macSayisi: 2, yatirilan: 30, oran: 3.5, kazanc: 105, durum: 'kazanan', tip: 'normal' },
    { kod: '12352', webId: 'W008', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '06-02-2026 15:00', macSayisi: 5, yatirilan: 100, oran: 12.7, kazanc: 0, durum: 'iptal', tip: 'canli' },
    { kod: '12353', webId: 'W009', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '05-02-2026 10:30', macSayisi: 3, yatirilan: 80, oran: 6.8, kazanc: 544, durum: 'kazanan', tip: 'normal' },
    { kod: '12354', webId: 'W010', bayi: 'Ana Bayi', sahibi: 'Admin', tarih: '04-02-2026 19:00', macSayisi: 4, yatirilan: 60, oran: 9.2, kazanc: 0, durum: 'kaybeden', tip: 'canli' },
];

// =====================
// SANAL TL ve BAKİYE MODELİ
// =====================
const defaultUsersData = [
    { username: 'Admin', type: 'admin', bakiye: 100000 },
    { username: 'Lion72', type: 'user', bakiye: 500 },
    { username: 'BayiAli', type: 'bayi', bakiye: 2000 },
    { username: 'User1', type: 'user', bakiye: 100 },
    { username: 'User2', type: 'user', bakiye: 50 }
];

let usersData = [];
let hesapHareketleri = [];
let paraYatirmaIstekleri = [];
let paraCekmeIstekleri = [];
let currentUsername = null;

const SANAL_LS_KEYS = {
    users: 'usersData',
    hareketler: 'hesapHareketleri',
    yatirma: 'paraYatirmaIstekleri',
    cekme: 'paraCekmeIstekleri'
};

function loadSanalTLState() {
    try {
        const storedUsers = JSON.parse(localStorage.getItem(SANAL_LS_KEYS.users) || 'null');
        usersData = Array.isArray(storedUsers) ? storedUsers : [...defaultUsersData];
    } catch (e) {
        usersData = [...defaultUsersData];
    }

    try {
        hesapHareketleri = JSON.parse(localStorage.getItem(SANAL_LS_KEYS.hareketler) || '[]');
    } catch (e) {
        hesapHareketleri = [];
    }

    try {
        paraYatirmaIstekleri = JSON.parse(localStorage.getItem(SANAL_LS_KEYS.yatirma) || '[]');
    } catch (e) {
        paraYatirmaIstekleri = [];
    }

    try {
        paraCekmeIstekleri = JSON.parse(localStorage.getItem(SANAL_LS_KEYS.cekme) || '[]');
    } catch (e) {
        paraCekmeIstekleri = [];
    }
}

function persistUsersData() {
    localStorage.setItem(SANAL_LS_KEYS.users, JSON.stringify(usersData));
}

function persistHareketler() {
    localStorage.setItem(SANAL_LS_KEYS.hareketler, JSON.stringify(hesapHareketleri));
}

function persistIstekler() {
    localStorage.setItem(SANAL_LS_KEYS.yatirma, JSON.stringify(paraYatirmaIstekleri));
    localStorage.setItem(SANAL_LS_KEYS.cekme, JSON.stringify(paraCekmeIstekleri));
}

function ensureUserExists(username) {
    if (!username) return null;
    let user = usersData.find(u => u.username === username);
    if (!user) {
        user = { username, type: username.toLowerCase() === 'admin' ? 'admin' : 'user', bakiye: 0 };
        usersData.push(user);
        persistUsersData();
    }
    return user;
}

function updateBakiyeSanalTLUI(username) {
    const user = usersData.find(u => u.username === username);
    const sanalTL = user ? user.bakiye : 0;
    const bakiyeSanalTLEl = document.getElementById('bakiyeSanalTL');
    if (bakiyeSanalTLEl) bakiyeSanalTLEl.textContent = `₺ ${sanalTL}`;
    const mobileSanalBalanceEl = document.getElementById('mobileSanalBalance');
    if (mobileSanalBalanceEl) mobileSanalBalanceEl.textContent = sanalTL;
}

function formatDateTR(isoDate) {
    const date = new Date(isoDate);
    return `${date.toLocaleDateString('tr-TR')} ${date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;
}

function formatAmount(amount) {
    return Number(amount || 0).toLocaleString('tr-TR');
}

function addHesapHareketi({ username, amount, islemTipi, actor }) {
    const entry = {
        id: `HH${Date.now()}`,
        username,
        amount,
        islemTipi,
        actor: actor || 'Admin',
        createdAt: new Date().toISOString()
    };
    hesapHareketleri.unshift(entry);
    hesapHareketleri = hesapHareketleri.slice(0, 100);
    persistHareketler();
}

function toplamSanalTL() {
    return usersData.reduce((sum, user) => sum + (Number(user.bakiye) || 0), 0);
}

function renderUserSelects() {
    const users = [...usersData].sort((a, b) => a.username.localeCompare(b.username, 'tr') );
    const depositSelect = document.getElementById('sanalDepositUser');
    const withdrawSelect = document.getElementById('sanalWithdrawUser');
    const optionsHtml = users.map(user => `<option value="${user.username}">${user.username} (Sanal TL: ${formatAmount(user.bakiye)})</option>`).join('');
    if (depositSelect) {
        const previous = depositSelect.value;
        depositSelect.innerHTML = optionsHtml;
        if (previous) depositSelect.value = previous;
    }
    if (withdrawSelect) {
        const previous = withdrawSelect.value;
        withdrawSelect.innerHTML = optionsHtml;
        if (previous) withdrawSelect.value = previous;
    }
}

function renderPendingRequests() {
    const container = document.getElementById('sanalRequestList');
    if (!container) return;
    const combined = [
        ...paraYatirmaIstekleri.map(req => ({ ...req, type: 'yatir' })),
        ...paraCekmeIstekleri.map(req => ({ ...req, type: 'cek' }))
    ].filter(req => (req.status || 'beklemede') === 'beklemede')
     .sort((a, b) => new Date(b.createdAt || b.tarih || Date.now()) - new Date(a.createdAt || a.tarih || Date.now()));

    if (combined.length === 0) {
        container.innerHTML = '<div class="hesap-empty">Henüz bekleyen istek yok.</div>';
        return;
    }

    const html = combined.map(req => {
        const created = formatDateTR(req.createdAt || req.tarih || new Date().toISOString());
        const typeLabel = req.type === 'yatir' ? 'Yatırma' : 'Çekme';
        return `
            <div class="hesap-list-item" data-id="${req.id}" data-type="${req.type}">
                <div class="hesap-list-text">
                    <div class="hesap-list-title">${req.username} - ${typeLabel}</div>
                    <div class="hesap-list-meta">${created} • ${formatAmount(req.amount)} Sanal TL</div>
                </div>
                <div class="hesap-list-actions">
                    <button class="hesap-mini-btn approve" data-action="approve" data-id="${req.id}" data-type="${req.type}">Onayla</button>
                    <button class="hesap-mini-btn reject" data-action="reject" data-id="${req.id}" data-type="${req.type}">Reddet</button>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = html;
}

function renderHesapHareketleriUI() {
    const section = document.getElementById('hesapHareketleriSection');
    if (!section) return;
    renderUserSelects();
    renderPendingRequests();

    const totalEl = document.getElementById('totalSanalTL');
    if (totalEl) totalEl.textContent = formatAmount(toplamSanalTL());

    const tableBody = document.getElementById('hesapHareketleriList');
    if (!tableBody) return;

    if (!hesapHareketleri.length) {
        tableBody.innerHTML = '<tr class="hesap-empty-row"><td colspan="5">Henüz hareket yok.</td></tr>';
        return;
    }

    const rows = hesapHareketleri.slice(0, 25).map(entry => {
        const pillClass = entry.islemTipi === 'Yatırma' ? 'success' : 'danger';
        return `
            <tr>
                <td>${formatDateTR(entry.createdAt)}</td>
                <td>${entry.username}</td>
                <td><span class="hesap-pill ${pillClass}">${entry.islemTipi}</span></td>
                <td>${formatAmount(entry.amount)}</td>
                <td>${entry.actor || 'Admin'}</td>
            </tr>
        `;
    }).join('');

    tableBody.innerHTML = rows;
}

function processSanalTL(action, username, amount, silent = false) {
    const numericAmount = Number(amount);
    if (!username || isNaN(numericAmount) || numericAmount <= 0) {
        showMessage('Geçerli bir miktar giriniz', 'error');
        return;
    }

    const user = ensureUserExists(username);
    if (!user) return;

    if (action === 'withdraw' && user.bakiye < numericAmount) {
        showMessage('Yetersiz Sanal TL', 'error');
        return;
    }

    user.bakiye = action === 'deposit' ? user.bakiye + numericAmount : user.bakiye - numericAmount;
    persistUsersData();

    addHesapHareketi({
        username,
        amount: numericAmount,
        islemTipi: action === 'deposit' ? 'Yatırma' : 'Çekme',
        actor: currentUsername || 'Admin'
    });

    if (currentUsername) {
        updateBakiyeSanalTLUI(currentUsername);
    }

    renderHesapHareketleriUI();

    if (!silent) {
        const actionText = action === 'deposit' ? 'Yatırıldı' : 'Çekildi';
        showMessage(`${username} için ${formatAmount(numericAmount)} Sanal TL ${actionText}`, 'success');
    }
}

function removeRequestById(id, type) {
    if (type === 'yatir') {
        paraYatirmaIstekleri = paraYatirmaIstekleri.filter(req => req.id !== id);
    } else {
        paraCekmeIstekleri = paraCekmeIstekleri.filter(req => req.id !== id);
    }
    persistIstekler();
}

function handleRequestAction(event) {
    const action = event.target.getAttribute('data-action');
    const requestId = event.target.getAttribute('data-id');
    const reqType = event.target.getAttribute('data-type');
    if (!action || !requestId || !reqType) return;

    const list = reqType === 'yatir' ? paraYatirmaIstekleri : paraCekmeIstekleri;
    const request = list.find(r => r.id === requestId);
    if (!request) return;

    if (action === 'approve') {
        processSanalTL(reqType === 'yatir' ? 'deposit' : 'withdraw', request.username, request.amount, true);
        removeRequestById(requestId, reqType);
        showMessage('İstek onaylandı', 'success');
    } else if (action === 'reject') {
        removeRequestById(requestId, reqType);
        showMessage('İstek reddedildi', 'info');
    }

    renderHesapHareketleriUI();
}

function setupHesapHareketleriUI() {
    const depositBtn = document.getElementById('sanalDepositBtn');
    const withdrawBtn = document.getElementById('sanalWithdrawBtn');
    const requestList = document.getElementById('sanalRequestList');

    if (depositBtn) {
        depositBtn.addEventListener('click', () => {
            const user = document.getElementById('sanalDepositUser')?.value;
            const amount = document.getElementById('sanalDepositAmount')?.value;
            processSanalTL('deposit', user, amount);
        });
    }

    if (withdrawBtn) {
        withdrawBtn.addEventListener('click', () => {
            const user = document.getElementById('sanalWithdrawUser')?.value;
            const amount = document.getElementById('sanalWithdrawAmount')?.value;
            processSanalTL('withdraw', user, amount);
        });
    }

    if (requestList) {
        requestList.addEventListener('click', handleRequestAction);
    }
}

function addSanalTLRequest(username, amount, type) {
    const numericAmount = Number(amount);
    if (!username || isNaN(numericAmount) || numericAmount <= 0) return;

    const request = {
        id: `RQ${Date.now()}`,
        username,
        amount: numericAmount,
        type: type === 'cek' ? 'cek' : 'yatir',
        status: 'beklemede',
        createdAt: new Date().toISOString()
    };

    if (request.type === 'yatir') {
        paraYatirmaIstekleri.unshift(request);
    } else {
        paraCekmeIstekleri.unshift(request);
    }

    persistIstekler();
    renderHesapHareketleriUI();
}

// Kullanıcıya göre kupon verilerini güncelle
function updateCouponDataForUser(username) {
    const isAdmin = username.toLowerCase() === 'admin';
    const bayiName = isAdmin ? 'Ana Bayi' : `Bayi-${username}`;
    const ownerName = username;
    
    couponsData.forEach(coupon => {
        coupon.bayi = bayiName;
        coupon.sahibi = ownerName;
    });
    
    console.log(`✅ Kupon verileri ${username} için güncellendi (Bayi: ${bayiName})`);
}

// ============================================
// SPOR TAB SEÇİMİ
// ============================================

function selectSportTab(clickedTab, sportName) {
    console.log('🎯 selectSportTab çağrıldı:', sportName);
    
    // Seçilen sekmeyi localStorage'a kaydet
    localStorage.setItem('lastActiveTab', sportName);
    // Sidebar sayfası seçimini temizle (sport tab'dayız)
    localStorage.removeItem('lastActiveSidebarPage');
    localStorage.removeItem('lastActiveSidebarText');
    
    // Sidebar nav-item'lardan active class'ını kaldır
    const navItems = document.querySelectorAll('.nav-item[data-target]');
    navItems.forEach(item => item.classList.remove('active'));
    
    // Hesap hareketleri bölümü sadece ilgili menüde görünsün
    const hesapSection = document.getElementById('hesapHareketleriSection');
    if (hesapSection) hesapSection.style.display = 'none';
    
    // Hesap Hareketleri 2 bölümü sadece ilgili menüde görünsün
    const hh2Section = document.getElementById('hesapHareketleri2Section');
    if (hh2Section) hh2Section.style.display = 'none';
    
    // Şifre Değiştir bölümü sadece ilgili menüde görünsün
    const sifreDegistirSection = document.getElementById('sifreDegistirSection');
    if (sifreDegistirSection) sifreDegistirSection.style.display = 'none';
    
    // Gelen Kutusu bölümü sadece ilgili menüde görünsün
    const gelenKutusuSection = document.getElementById('gelenKutusuSection');
    if (gelenKutusuSection) gelenKutusuSection.style.display = 'none';
    
    // Rapor detay bölümü sadece ilgili menüde görünsün
    const raporSection = document.getElementById('raporDetaySection');
    if (raporSection) raporSection.style.display = 'none';
    
    // Rapor Detay Günlük bölümü sadece ilgili menüde görünsün
    const raporGunlukSection = document.getElementById('raporDetayGunlukSection');
    if (raporGunlukSection) raporGunlukSection.style.display = 'none';
    
    // Bayi Çöp Kutusu bölümü sadece ilgili menüde görünsün
    const bayiCopKutusuSection = document.getElementById('bayiCopKutusuSection');
    if (bayiCopKutusuSection) bayiCopKutusuSection.style.display = 'none';
    
    // Hesabım bölümü sadece ilgili menüde görünsün
    const hesabimSection = document.getElementById('hesabimSection');
    if (hesabimSection) hesabimSection.style.display = 'none';
    
    // Tüm tablardan active class'ını kaldır
    const allTabs = document.querySelectorAll('.sport-tab');
    allTabs.forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Seçilen tab'ı bul ve aktif yap
    if (!clickedTab) {
        // Eğer clickedTab null ise, spor adına göre bul
        const sportLabels = {
            'CANLI BAHİS': '⚽\nCANLI BAHİS',
            'FUTBOL': '⚽\nFUTBOL',
            'BASKETBOL': '🏀\nBASKETBOL',
            'VOLEYBOL': '🏐\nVOLEYBOL',
            'TENİS': '🎾\nTENİS'
        };
        
        // Doğru tab'ı bul
        for (let tab of allTabs) {
            if (tab.textContent.includes(sportName.split('\n').pop() || sportName)) {
                clickedTab = tab;
                break;
            }
        }
    }
    
    // Seçilen tab'ı aktif yap
    if (clickedTab) {
        clickedTab.classList.add('active');
    }
    
    const rightSidebar = document.querySelector('.right-sidebar');
    
    // Her sekme değişiminde Mod 2 bölümünü gizle
    const mod2Section = document.getElementById('kuponlarMod2Section');
    if (mod2Section) mod2Section.style.display = 'none';

    // Canlı Bahis seçildiyse
    if (sportName === 'CANLI BAHİS') {
        console.log('📺 CANLI BAHİS modu aktif');
        
        const liveSection = document.getElementById('liveMatchesSection');
        const normalSection = document.getElementById('normalMenuSection');
        const filterSection = document.getElementById('filterSection');
        const matchesSection = document.querySelector('.matches-section');
        const detailSection = document.getElementById('liveMatchDetailSection');
        const kuponSection = document.getElementById('kuponYonetimSection');
        
        if (liveSection) liveSection.style.display = 'block';
        if (normalSection) normalSection.style.display = 'none';
        if (filterSection) filterSection.style.display = 'none';
        if (matchesSection) matchesSection.style.display = 'none';
        if (detailSection) detailSection.style.display = 'none';
        if (kuponSection) kuponSection.style.display = 'none';
        if (rightSidebar) rightSidebar.style.display = 'block';
        
        loadLiveMatches();
        showMessage('Canlı maçlar yükleniyor...', 'info');
        
    } else {
        // Normal mod
        console.log('📺 Normal spor modu:', sportName);
        
        const liveSection = document.getElementById('liveMatchesSection');
        const normalSection = document.getElementById('normalMenuSection');
        const filterSection = document.getElementById('filterSection');
        const matchesSection = document.querySelector('.matches-section');
        const detailSection = document.getElementById('liveMatchDetailSection');
        const kuponSection = document.getElementById('kuponYonetimSection');
        const matchCount = document.getElementById('matchCount');
        
        if (liveSection) liveSection.style.display = 'none';
        if (normalSection) normalSection.style.display = 'block';
        if (filterSection) filterSection.style.display = 'block';
        if (matchesSection) matchesSection.style.display = 'block';
        if (detailSection) detailSection.style.display = 'none';
        if (kuponSection) kuponSection.style.display = 'none';
        
        switch(sportName) {
            case 'FUTBOL':
                loadPreMatches();
                showMessage('Futbol maçları yükleniyor...', 'info');
                if (rightSidebar) rightSidebar.style.display = 'block';
                break;
            case 'BASKETBOL':
            case 'VOLEYBOL':
            case 'TENİS':
                if (matchCount) matchCount.textContent = '0';
                showComingSoon(sportName);
                showMessage(`${sportName} çok yakında...`, 'info');
                if (rightSidebar) rightSidebar.style.display = 'none';
                break;
            default:
                showMessage(`${sportName} maçları gösteriliyor`, 'info');
                if (rightSidebar) rightSidebar.style.display = 'none';
        }
    }
}

// ============================================
// CANLI BAHİS FONKSİYONLARI
// ============================================

async function loadLiveMatches() {
    console.log('🔄 loadLiveMatches başladı');
    try {
        // Lokal JSON'dan yükle (stabil ve offline)
        const timestamp = new Date().getTime();
        const response = await fetch(`live_matches.json?t=${timestamp}`);
        const data = await response.json();
        const newMatches = data.matches || [];
        
        // Sadece yeni veri varsa güncelle, yoksa mevcut veriyi koru
        if (newMatches.length > 0) {
            liveMatchesData = newMatches;
            console.log('✅ Canlı maç sayısı (local):', liveMatchesData.length);
        } else if (liveMatchesData.length > 0) {
            console.log('⚠️ JSON boş, mevcut canlı maçlar korunuyor:', liveMatchesData.length);
        } else {
            console.log('⚠️ Hiç canlı maç yok, demo veriler yüklenecek');
            liveMatchesData = getDemoLiveMatches();
        }
        
        // Maç sayısını güncelle
        const countEl = document.getElementById('liveMatchCount');
        if (countEl) countEl.textContent = liveMatchesData.length;
        
        displayLiveMatches();
    } catch (error) {
        console.error('❌ Canlı maçlar yüklenemedi:', error);
        // Hata durumunda mevcut veri varsa koru, yoksa demo veri kullan
        if (liveMatchesData.length === 0) {
            liveMatchesData = getDemoLiveMatches();
            showMessage('Demo veriler gösteriliyor', 'warning');
        } else {
            console.log('⚠️ Hata oluştu ama mevcut veriler korunuyor:', liveMatchesData.length);
        }
        displayLiveMatches();
    }
}

function getDemoLiveMatches() {
    return [
        {
            "id": "001",
            "time": "CANLI",
            "home_team": "fenerbahçe",
            "away_team": "galatasaray",
            "league": "turkey_super_lig",
            "score": "1-0",
            "minute": "45+2",
            "odds": {
                "1": 2.15,
                "X": 3.50,
                "2": 3.80,
                "1X": 1.35,
                "X2": 2.10,
                "12": 2.55,
                "over_2_5": 1.75,
                "under_2_5": 2.05,
            }
        },
        {
            "id": "002",
            "time": "CANLI",
            "home_team": "besiktas",
            "away_team": "trabzonspor",
            "league": "turkey_super_lig",
            "score": "2-1",
            "minute": "67",
            "odds": {
                "1": 1.95,
                "X": 3.40,
                "2": 4.20,
                "over_2_5": 1.65,
                "under_2_5": 2.20,
            }
        }
    ];
}

function searchLiveMatches(query) {
    searchQuery = query.toLowerCase().trim();
    displayLiveMatches();
}

function clearLiveSearch() {
    searchQuery = '';
    const searchInput = document.getElementById('liveSearchInput');
    if (searchInput) searchInput.value = '';
    displayLiveMatches();
}

function toggleAllMatches() {
    allMatchesExpanded = !allMatchesExpanded;
    
    const icon = document.getElementById('expandAllIcon');
    const btn = document.getElementById('expandAllBtn');
    
    if (allMatchesExpanded) {
        // Tümünü aç - openOddsMatches dizisini de güncelle
        document.querySelectorAll('.live-match-odds').forEach(el => {
            el.classList.add('show');
            // Match ID'yi al ve openOddsMatches'e ekle
            const matchId = el.id.replace('odds-', '');
            if (matchId && !openOddsMatches.includes(matchId)) {
                openOddsMatches.push(matchId);
            }
        });
        document.querySelectorAll('.live-match-toggle').forEach(el => {
            el.classList.add('expanded');
            el.textContent = '-';
        });
        if (icon) icon.textContent = '-';
        if (btn) btn.innerHTML = '<span id="expandAllIcon">-</span> Tüm Maçları Kapat';
    } else {
        // Tümünü kapat - openOddsMatches dizisini temizle
        openOddsMatches = [];
        document.querySelectorAll('.live-match-odds').forEach(el => el.classList.remove('show'));
        document.querySelectorAll('.live-match-toggle').forEach(el => {
            el.classList.remove('expanded');
            el.textContent = '+';
        });
        if (icon) icon.textContent = '+';
        if (btn) btn.innerHTML = '<span id="expandAllIcon">+</span> Tüm Maçları Aç';
    }
}

function toggleFavorite(matchId, event) {
    event.stopPropagation(); // Maçın kendisine tıklamayı engelle
    
    const index = favoriteMatches.indexOf(matchId);
    
    if (index > -1) {
        // Favorilerden çıkar
        favoriteMatches.splice(index, 1);
        showMessage('Favorilerden çıkarıldı', 'favorite');
    } else {
        // Favorilere ekle
        favoriteMatches.push(matchId);
        showMessage('Favorilere eklendi', 'favorite');
    }
    
    // localStorage'a kaydet
    localStorage.setItem('favoriteMatches', JSON.stringify(favoriteMatches));
    
    // Listeyi yeniden render et
    displayLiveMatches();
}

function displayLiveMatches() {
    console.log('🖼️ displayLiveMatches');
    const listContainer = document.getElementById('liveMatchesList');
    const myMatchesContainer = document.getElementById('myMatchesList');
    const myMatchesSection = document.getElementById('myMatchesSection');
    
    if (!listContainer) {
        console.error('❌ liveMatchesList yok!');
        return;
    }
    
    listContainer.innerHTML = '';
    if (myMatchesContainer) myMatchesContainer.innerHTML = '';
    
    if (liveMatchesData.length === 0) {
        listContainer.innerHTML = '<div style="padding: 20px; text-align: center; color: #666;">Şu anda canlı maç bulunmuyor</div>';
        return;
    }
    
    // Filtreleme (arama)
    let filteredMatches = liveMatchesData;
    if (searchQuery) {
        filteredMatches = liveMatchesData.filter(match => {
            const searchText = `${match.home_team} ${match.away_team} ${match.league}`.toLowerCase();
            return searchText.includes(searchQuery);
        });
    }
    
    // Sıralama KALDIRILDI - Maçlar orijinal sırada kalmalı
    // Bahis seçildiğinde maçların yeri değişmesin
    
    // Maçlarım bölümü (kuponda olanlar)
    const matchesInBet = currentBets.map(bet => bet.matchName);
    const myMatches = filteredMatches.filter(match => {
        const matchName = `${match.home_team} - ${match.away_team}`;
        return matchesInBet.some(name => name.includes(match.home_team) || name.includes(match.away_team));
    });
    
    if (myMatches.length > 0 && myMatchesContainer) {
        myMatches.forEach(match => {
            const matchEl = createLiveMatchElement(match);
            myMatchesContainer.appendChild(matchEl);
        });
        if (myMatchesSection) myMatchesSection.style.display = 'block';
    } else {
        if (myMatchesSection) myMatchesSection.style.display = 'none';
    }
    
    // Tüm maçlar
    if (filteredMatches.length === 0) {
        listContainer.innerHTML = '<div style="padding: 20px; text-align: center; color: #666;">Arama sonucu bulunamadı</div>';
    } else {
        filteredMatches.forEach(match => {
            const matchEl = createLiveMatchElement(match);
            listContainer.appendChild(matchEl);
        });
    }
    
    console.log('✅ Render tamamlandı:', filteredMatches.length, 'maç');
}

// ============================================
// ÖN BAHİS (PRE-MATCH) FONKSİYONLARI
// ============================================

async function loadPreMatches() {
    console.log('🔄 loadPreMatches başladı');
    try {
        // Lokal JSON'dan yükle (stabil ve offline)
        const timestamp = new Date().getTime();
        const response = await fetch(`pre_matches.json?t=${timestamp}`);
        const data = await response.json();
        const newMatches = data.matches || [];
        
        // Sadece yeni veri varsa güncelle, yoksa mevcut veriyi koru
        if (newMatches.length > 0) {
            preMatchesData = newMatches;
            console.log('✅ Ön bahis maç sayısı (local):', preMatchesData.length);
            showMessage(`${preMatchesData.length} futbol maçı yüklendi`, 'success');
        } else if (preMatchesData.length > 0) {
            console.log('⚠️ JSON boş, mevcut ön bahis maçları korunuyor:', preMatchesData.length);
        } else {
            console.log('⚠️ Hiç ön bahis maçı yok, demo veriler yüklenecek');
            preMatchesData = getDemoPreMatches();
            showMessage('Demo veriler gösteriliyor', 'warning');
        }
        
        // Maç sayısını güncelle
        const countEl = document.getElementById('matchCount');
        if (countEl) countEl.textContent = preMatchesData.length;
        
        displayPreMatches();
    } catch (error) {
        console.error('❌ Ön bahis maçları yüklenemedi:', error);
        // Hata durumunda mevcut veri varsa koru, yoksa demo veri kullan
        if (preMatchesData.length === 0) {
            preMatchesData = getDemoPreMatches();
            showMessage('Demo veriler gösteriliyor', 'warning');
        } else {
            console.log('⚠️ Hata oluştu ama mevcut veriler korunuyor:', preMatchesData.length);
        }
        displayPreMatches();
    }
}

function getDemoPreMatches() {
    return [
        {
            "id": "101",
            "time": "14:00",
            "date": "2026-02-11",
            "home_team": "juventus",
            "away_team": "milan",
            "league": "italy_serie_a",
            "odds": {
                "1": 2.10,
                "X": 3.60,
                "2": 3.90,
                "over_2_5": 1.70,
                "under_2_5": 2.10,
            }
        },
        {
            "id": "102",
            "time": "18:00",
            "date": "2026-02-11",
            "home_team": "manchester_city",
            "away_team": "manchester_united",
            "league": "england_premier_league",
            "odds": {
                "1": 1.85,
                "X": 3.80,
                "2": 4.50,
                "over_2_5": 1.75,
                "under_2_5": 2.05,
            }
        }
    ];
}

function displayPreMatches() {
    console.log('🖼️ displayPreMatches');
    const matchesSection = document.querySelector('.matches-section');
    if (!matchesSection) {
        console.error('❌ matches-section bulunamadı');
        return;
    }
    
    // Filtre değerlerini al
    const dateFilter = document.getElementById('dateFilter')?.value || 'all';
    const timeFilter = document.getElementById('timeFilter')?.value || 'all';
    const leagueFilter = document.getElementById('leagueFilter')?.value || '';
    const searchText = document.getElementById('matchSearch')?.value?.toLowerCase() || '';
    
    // Filtreleri uygula
    let filteredMatches = preMatchesData.filter(match => {
        // Arama filtresi
        if (searchText) {
            const matchText = `${match.home_team} ${match.away_team} ${match.league}`.toLowerCase();
            if (!matchText.includes(searchText)) return false;
        }
        
        // Tarih filtresi
        if (dateFilter && dateFilter !== 'all' && dateFilter !== '') {
            if (match.date !== dateFilter) {
                return false;
            }
        }
        
        // Lig filtresi - TAM EŞLEŞME
        if (leagueFilter && match.league !== leagueFilter) {
            return false;
        }
        
        return true;
    });
    
    // Liglere göre grupla
    const matchesByLeague = {};
    filteredMatches.forEach(match => {
        if (!matchesByLeague[match.league]) {
            matchesByLeague[match.league] = [];
        }
        matchesByLeague[match.league].push(match);
    });
    
    // HTML oluştur
    let html = `
        <div class="league-header">
            <h3>⚽ Futbol - Ön Bahis</h3>
            <div class="league-info">Toplam Maç Sayısı: <strong id="filteredMatchCount">${filteredMatches.length}</strong></div>
        </div>
    `;
    
    // Filtre sonucu boşsa
    if (filteredMatches.length === 0) {
        html += '<div style="padding: 40px; text-align: center; color: #999; font-size: 16px;">🔍 Filtre kriterlerine uygun maç bulunamadı</div>';
        matchesSection.innerHTML = html;
        updateMatchCount(0);
        return;
    }
    
    // Her lig için tablo
    Object.keys(matchesByLeague).sort().forEach(league => {
        const matches = matchesByLeague[league];
        html += `
            <div class="league-matches">
                <div class="league-title">${league}</div>
                <table class="match-table-compact">
                    <thead>
                        <tr>
                            <th style="width: 50px;">ID</th>
                            <th style="width: 100px;">Tarih-Saat</th>
                            <th style="width: 200px; text-align: left;">Ev Sahibi</th>
                            <th style="width: 200px; text-align: left;">Deplasman</th>
                            <th style="width: 50px;">Mbs</th>
                            <th style="width: 60px;">1</th>
                            <th style="width: 60px;">X</th>
                            <th style="width: 60px;">2</th>
                            <th style="width: 60px;">Alt</th>
                            <th style="width: 60px;">Üst</th>
                            <th style="width: 50px;">Diğer</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        matches.forEach((match, idx) => {
            const matchId = idx + 1;
            const dateTime = `${match.date?.substring(0, 3) || 'Pzt'} ${match.time || '19:00'}`;
            const odds1 = match.odds['1'] || '-';
            const oddsX = match.odds['X'] || '-';
            const odds2 = match.odds['2'] || '-';
            const oddsAlt = match.odds['under_2_5'] || '1.87';
            const oddsUst = match.odds['over_2_5'] || '2.00';
            const matchName = `${match.home_team} - ${match.away_team}`;
            const escapedMatchName = matchName.replace(/'/g, "\\'");
            
            // Toplam bahis seçeneği sayısını hesapla
            const totalOdds = Object.keys(match.odds || {}).length;
            const displayedOdds = 5; // Tabloda gösterilen: 1, X, 2, Alt, Üst
            const hiddenOdds = Math.max(0, totalOdds - displayedOdds);
            
            // Gizli bahis seçenekleri - API'den gelen TÜM bahisler
            const hiddenBets = [];
            
            // Çift Şans
            if (match.odds['1X']) hiddenBets.push({label: '1X', odd: match.odds['1X'], desc: 'Çift Şans'});
            if (match.odds['X2']) hiddenBets.push({label: 'X2', odd: match.odds['X2'], desc: 'Çift Şans'});
            if (match.odds['12']) hiddenBets.push({label: '12', odd: match.odds['12'], desc: 'Çift Şans'});
            
            // Alt/Üst 0.5
            if (match.odds['over_0_5']) hiddenBets.push({label: 'Üst 0.5', odd: match.odds['over_0_5'], desc: 'Alt/Üst 0.5'});
            if (match.odds['under_0_5']) hiddenBets.push({label: 'Alt 0.5', odd: match.odds['under_0_5'], desc: 'Alt/Üst 0.5'});
            
            // Alt/Üst 1.5
            if (match.odds['over_1_5']) hiddenBets.push({label: 'Üst 1.5', odd: match.odds['over_1_5'], desc: 'Alt/Üst 1.5'});
            if (match.odds['under_1_5']) hiddenBets.push({label: 'Alt 1.5', odd: match.odds['under_1_5'], desc: 'Alt/Üst 1.5'});
            
            // Alt/Üst 3.5
            if (match.odds['over_3_5']) hiddenBets.push({label: 'Üst 3.5', odd: match.odds['over_3_5'], desc: 'Alt/Üst 3.5'});
            if (match.odds['under_3_5']) hiddenBets.push({label: 'Alt 3.5', odd: match.odds['under_3_5'], desc: 'Alt/Üst 3.5'});
            
            // Alt/Üst 4.5
            if (match.odds['over_4_5']) hiddenBets.push({label: 'Üst 4.5', odd: match.odds['over_4_5'], desc: 'Alt/Üst 4.5'});
            if (match.odds['under_4_5']) hiddenBets.push({label: 'Alt 4.5', odd: match.odds['under_4_5'], desc: 'Alt/Üst 4.5'});
            
            // Alt/Üst 5.5
            if (match.odds['over_5_5']) hiddenBets.push({label: 'Üst 5.5', odd: match.odds['over_5_5'], desc: 'Alt/Üst 5.5'});
            if (match.odds['under_5_5']) hiddenBets.push({label: 'Alt 5.5', odd: match.odds['under_5_5'], desc: 'Alt/Üst 5.5'});
            
            // İki Takım Gol
            if (match.odds['both_score_yes']) hiddenBets.push({label: 'Var', odd: match.odds['both_score_yes'], desc: 'İki Takım Gol'});
            if (match.odds['both_score_no']) hiddenBets.push({label: 'Yok', odd: match.odds['both_score_no'], desc: 'İki Takım Gol'});
            
            // İlk Yarı/Maç Sonu
            if (match.odds['ht_ft_1_1']) hiddenBets.push({label: '1/1', odd: match.odds['ht_ft_1_1'], desc: 'İY/MS'});
            if (match.odds['ht_ft_1_X']) hiddenBets.push({label: '1/X', odd: match.odds['ht_ft_1_X'], desc: 'İY/MS'});
            if (match.odds['ht_ft_1_2']) hiddenBets.push({label: '1/2', odd: match.odds['ht_ft_1_2'], desc: 'İY/MS'});
            if (match.odds['ht_ft_X_1']) hiddenBets.push({label: 'X/1', odd: match.odds['ht_ft_X_1'], desc: 'İY/MS'});
            if (match.odds['ht_ft_X_X']) hiddenBets.push({label: 'X/X', odd: match.odds['ht_ft_X_X'], desc: 'İY/MS'});
            if (match.odds['ht_ft_X_2']) hiddenBets.push({label: 'X/2', odd: match.odds['ht_ft_X_2'], desc: 'İY/MS'});
            if (match.odds['ht_ft_2_1']) hiddenBets.push({label: '2/1', odd: match.odds['ht_ft_2_1'], desc: 'İY/MS'});
            if (match.odds['ht_ft_2_X']) hiddenBets.push({label: '2/X', odd: match.odds['ht_ft_2_X'], desc: 'İY/MS'});
            if (match.odds['ht_ft_2_2']) hiddenBets.push({label: '2/2', odd: match.odds['ht_ft_2_2'], desc: 'İY/MS'});
            
            // Tek/Çift
            if (match.odds['odd']) hiddenBets.push({label: 'Tek', odd: match.odds['odd'], desc: 'Tek/Çift'});
            if (match.odds['even']) hiddenBets.push({label: 'Çift', odd: match.odds['even'], desc: 'Tek/Çift'});
            
            // Mbs değerini hesapla
            let mbsValue = '1';
            let mbsClass = 'mbs-red';
            if (odds1 !== '-' && odds2 !== '-') {
                const o1 = parseFloat(odds1);
                const o2 = parseFloat(odds2);
                if (o2 < o1 - 0.5) {
                    mbsValue = '3';
                    mbsClass = 'mbs-blue';
                } else if (Math.abs(o1 - o2) < 0.5) {
                    mbsValue = '5';
                    mbsClass = 'mbs-gray';
                }
            }
            
            const rowId = `match-${match.id || matchId}`;
            
            html += `
                <tr class="match-main-row">
                    <td style="text-align: center; font-weight: 600; color: #1976D2;">${matchId}</td>
                    <td style="font-size: 13px;">${dateTime}</td>
                    <td style="text-align: left; font-weight: 500;">${match.home_team}</td>
                    <td style="text-align: left; font-weight: 500;">${match.away_team}</td>
                    <td style="text-align: center;"><span class="mbs-badge ${mbsClass}">${mbsValue}</span></td>
                    <td><button class="odds-cell${odds1 !== '-' && parseFloat(odds1) < 2.5 ? ' odds-red' : ''}" onclick="addBet('${escapedMatchName}', '1', ${odds1})">${typeof odds1 === 'number' ? odds1.toFixed(2) : odds1}</button></td>
                    <td><button class="odds-cell" onclick="addBet('${escapedMatchName}', 'X', ${oddsX})">${typeof oddsX === 'number' ? oddsX.toFixed(2) : oddsX}</button></td>
                    <td><button class="odds-cell" onclick="addBet('${escapedMatchName}', '2', ${odds2})">${typeof odds2 === 'number' ? odds2.toFixed(2) : odds2}</button></td>
                    <td><button class="odds-cell" onclick="addBet('${escapedMatchName}', 'Alt 2.5', ${oddsAlt})">${typeof oddsAlt === 'number' ? oddsAlt.toFixed(2) : oddsAlt}</button></td>
                    <td><button class="odds-cell" onclick="addBet('${escapedMatchName}', 'Üst 2.5', ${oddsUst})">${typeof oddsUst === 'number' ? oddsUst.toFixed(2) : oddsUst}</button></td>
                    <td style="text-align: center;">
                        ${hiddenOdds > 0 ? `<button class="more-odds-btn" onclick="toggleExtraOdds('${rowId}')" title="Daha fazla bahis seçeneği">+${hiddenOdds}</button>` : ''}
                    </td>
                </tr>
                ${hiddenBets.length > 0 ? `
                <tr class="match-extra-row" id="${rowId}" style="display: none;">
                    <td colspan="11" style="background: #f9f9f9; padding: 15px;">
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px;">
                            ${hiddenBets.map(bet => `
                                <button class="odds-cell extra-odd-cell" onclick="addBet('${escapedMatchName}', '${bet.label}', ${bet.odd})" title="${bet.desc || ''}">
                                    <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
                                        <span style="font-size: 10px; color: #888; text-transform: uppercase;">${bet.desc || ''}</span>
                                        <span style="font-size: 12px; font-weight: 600; color: #333;">${bet.label}</span>
                                        <span style="font-weight: bold; font-size: 14px; color: #1976d2;">${bet.odd.toFixed(2)}</span>
                                    </div>
                                </button>
                            `).join('')}
                        </div>
                    </td>
                </tr>
                ` : ''}
            `;
        });
        
        html += `
                    </tbody>
                </table>
            </div>
        `;
    });
    
    matchesSection.innerHTML = html;
    updateMatchCount(filteredMatches.length);
    console.log('✅ displayPreMatches tamamlandı');
}

// Maç sayısını güncelle
function updateMatchCount(count) {
    const matchCountEl = document.getElementById('matchCount');
    if (matchCountEl) {
        matchCountEl.textContent = count;
    }
}

// Filtreleme event listener'ları ekle
function setupFilterListeners() {
    const dateFilter = document.getElementById('dateFilter');
    const timeFilter = document.getElementById('timeFilter');
    const leagueFilter = document.getElementById('leagueFilter');
    const matchSearch = document.getElementById('matchSearch');
    const clearBtn = document.querySelector('.filter-clear-btn');
    
    if (dateFilter) dateFilter.addEventListener('change', displayPreMatches);
    if (timeFilter) timeFilter.addEventListener('change', displayPreMatches);
    if (leagueFilter) leagueFilter.addEventListener('change', displayPreMatches);
    if (matchSearch) matchSearch.addEventListener('input', displayPreMatches);
    
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if (dateFilter) dateFilter.value = 'all';
            if (timeFilter) timeFilter.value = 'all';
            if (leagueFilter) leagueFilter.value = '';
            if (matchSearch) matchSearch.value = '';
            displayPreMatches();
        });
    }
}

function createLiveMatchElement(match) {
    const div = document.createElement('div');
    div.className = 'live-match-item';
    
    const isFavorite = favoriteMatches.includes(match.id);
    const starClass = isFavorite ? 'favorite-star active' : 'favorite-star';
    const starIcon = isFavorite ? '★' : '☆';
    
    // Oranların açık/kapalı durumunu koru
    const isOddsOpen = openOddsMatches.includes(match.id);
    const oddsShowClass = isOddsOpen ? 'show' : '';
    const toggleExpandedClass = isOddsOpen ? 'expanded' : '';
    const toggleIcon = isOddsOpen ? '-' : '+';
    
    div.innerHTML = `
        <div class="live-match-header" onclick="toggleLiveMatchOdds('${match.id}')">
            <span class="${starClass}" onclick="toggleFavorite('${match.id}', event)" title="Favorilere ekle/çıkar">${starIcon}</span>
            <div class="live-match-info">
                <div class="live-match-league">${match.league}</div>
                <div class="live-match-teams">${match.home_team} - ${match.away_team}</div>
            </div>
            <div style="display: flex; align-items: center;">
                <span class="live-match-score">${match.score}</span>
                <span class="live-match-time">
                    <span class="live-match-minute">${match.minute}</span>
                    <span class="live-match-period">${match.period || ''}</span>
                </span>
                <span class="live-match-toggle ${toggleExpandedClass}" id="toggle-${match.id}">${toggleIcon}</span>
            </div>
        </div>
        <div class="live-match-odds ${oddsShowClass}" id="odds-${match.id}">
            <div class="live-odds-grid">
                <div class="live-odd-btn" data-match-id="${match.id}" data-odd-key="1" onclick="event.stopPropagation(); addLiveBet('${match.id}', '1', ${match.odds['1']})">
                    <span class="live-odd-label">1</span>
                    <span class="live-odd-value">${match.odds['1'].toFixed(2)}</span>
                </div>
                <div class="live-odd-btn" data-match-id="${match.id}" data-odd-key="X" onclick="event.stopPropagation(); addLiveBet('${match.id}', 'X', ${match.odds['X']})">
                    <span class="live-odd-label">X</span>
                    <span class="live-odd-value">${match.odds['X'].toFixed(2)}</span>
                </div>
                <div class="live-odd-btn" data-match-id="${match.id}" data-odd-key="2" onclick="event.stopPropagation(); addLiveBet('${match.id}', '2', ${match.odds['2']})">
                    <span class="live-odd-label">2</span>
                    <span class="live-odd-value">${match.odds['2'].toFixed(2)}</span>
                </div>
            </div>
        </div>
        <button class="btn btn-info btn-block" style="margin-top: 8px;" onclick="showLiveMatchDetail('${match.id}')">
            Tüm Oranları Gör
        </button>
    `;
    
    return div;
}

function toggleLiveMatchOdds(matchId) {
    const oddsEl = document.getElementById(`odds-${matchId}`);
    const toggleEl = document.getElementById(`toggle-${matchId}`);
    
    if (!oddsEl || !toggleEl) return;
    
    // DİĞER MAÇLARIN ORANLARINI KAPATMA - Her maç bağımsız olsun
    // Önceki davranış kaldırıldı - artık diğer maçların oranları kapanmıyor
    
    // Bu maçı toggle
    const isOpening = !oddsEl.classList.contains('show');
    oddsEl.classList.toggle('show');
    toggleEl.classList.toggle('expanded');
    
    // Açık maçlar listesini güncelle (yenileme sonrası durumu korumak için)
    if (isOpening) {
        if (!openOddsMatches.includes(matchId)) {
            openOddsMatches.push(matchId);
        }
        showLiveMatchDetail(matchId);
    } else {
        openOddsMatches = openOddsMatches.filter(id => id !== matchId);
    }
}

function addLiveBet(matchId, betType, odd) {
    console.log('🎯 addLiveBet çağrıldı:', matchId, betType, odd);
    const match = liveMatchesData.find(m => m.id === matchId);
    if (!match) {
        console.error('❌ Maç bulunamadı:', matchId);
        return;
    }
    
    const matchName = `${match.home_team} - ${match.away_team}`;
    console.log('✅ Maç bulundu:', matchName);
    addBet(matchName, betType, odd);
}

function showLiveMatchDetail(matchId) {
    const match = liveMatchesData.find(m => m.id === matchId);
    if (!match) return;
    
    currentSelectedMatch = match;
    
    const filterSection = document.getElementById('filterSection');
    const matchesSection = document.querySelector('.matches-section');
    const detailSection = document.getElementById('liveMatchDetailSection');
    
    if (filterSection) filterSection.style.display = 'none';
    if (matchesSection) matchesSection.style.display = 'none';
    if (detailSection) {
        detailSection.style.display = 'block';
        renderLiveMatchDetail(match);
    }
}

function renderLiveMatchDetail(match) {
    const titleEl = document.getElementById('matchDetailTitle');
    const contentEl = document.getElementById('liveMatchDetailContent');
    
    if (titleEl) titleEl.textContent = `${match.home_team} - ${match.away_team}`;
    if (!contentEl) return;
    
    let html = `
        <div class="match-detail-score">
            <div class="match-detail-teams">${match.home_team} <span style="color: #999; font-size: 12px;">(${match.minute})</span> <span style="color: #2196F3; font-size: 20px; font-weight: bold;">${match.score}</span> ${match.away_team}</div>
            <div class="match-detail-time">📍 ${match.league}</div>
        </div>
        
        <div class="detailed-odds-section">
    `;
    
    // Bahis kategorileri ve adları - KAPSAMLI (38+ Seçenek)
    const categoryConfig = {
        'Maç Sonucu': {
            items: ['1', 'X', '2'],
            names: {
                '1': '1 (Ev Sahibi)',
                'X': 'X (Beraberlik)',
                '2': '2 (Deplasman)'
            }
        },
        'Çift Şans': {
            items: ['1X', 'X2', '12'],
            names: {
                '1X': '1 veya X',
                'X2': 'X veya 2',
                '12': '1 veya 2'
            }
        },
        'Alt/Üst 0.5': {
            items: ['over_0_5', 'under_0_5'],
            names: {
                'over_0_5': 'Üst 0.5',
                'under_0_5': 'Alt 0.5'
            }
        },
        'Alt/Üst 1.5': {
            items: ['over_1_5', 'under_1_5'],
            names: {
                'over_1_5': 'Üst 1.5',
                'under_1_5': 'Alt 1.5'
            }
        },
        'Alt/Üst 2.5': {
            items: ['over_2_5', 'under_2_5'],
            names: {
                'over_2_5': 'Üst 2.5',
                'under_2_5': 'Alt 2.5'
            }
        },
        'Alt/Üst 3.5': {
            items: ['over_3_5', 'under_3_5'],
            names: {
                'over_3_5': 'Üst 3.5',
                'under_3_5': 'Alt 3.5'
            }
        },
        'Alt/Üst 4.5': {
            items: ['over_4_5', 'under_4_5'],
            names: {
                'over_4_5': 'Üst 4.5',
                'under_4_5': 'Alt 4.5'
            }
        },
        'Alt/Üst 5.5': {
            items: ['over_5_5', 'under_5_5'],
            names: {
                'over_5_5': 'Üst 5.5',
                'under_5_5': 'Alt 5.5'
            }
        },
        'Alt/Üst 6.5': {
            items: ['over_6_5', 'under_6_5'],
            names: {
                'over_6_5': 'Üst 6.5',
                'under_6_5': 'Alt 6.5'
            }
        },
        'Her İki Takım Gol': {
            items: ['both_score_yes', 'both_score_no'],
            names: {
                'both_score_yes': 'Evet',
                'both_score_no': 'Hayır'
            }
        },
        'İlk Yarı/Maç Sonu': {
            items: ['ht_ft_1_1', 'ht_ft_1_X', 'ht_ft_1_2', 'ht_ft_X_1', 'ht_ft_X_X', 'ht_ft_X_2', 'ht_ft_2_1', 'ht_ft_2_X', 'ht_ft_2_2'],
            names: {
                'ht_ft_1_1': '1/1',
                'ht_ft_1_X': '1/X',
                'ht_ft_1_2': '1/2',
                'ht_ft_X_1': 'X/1',
                'ht_ft_X_X': 'X/X',
                'ht_ft_X_2': 'X/2',
                'ht_ft_2_1': '2/1',
                'ht_ft_2_X': '2/X',
                'ht_ft_2_2': '2/2'
            }
        },
        'İlk Yarı Sonucu': {
            items: ['ht_1', 'ht_X', 'ht_2'],
            names: {
                'ht_1': '1. Yarı: 1',
                'ht_X': '1. Yarı: X',
                'ht_2': '1. Yarı: 2'
            }
        },
        'İlk Yarı Alt/Üst': {
            items: ['ht_over_0_5', 'ht_under_0_5', 'ht_over_1_5', 'ht_under_1_5'],
            names: {
                'ht_over_0_5': '1Y Üst 0.5',
                'ht_under_0_5': '1Y Alt 0.5',
                'ht_over_1_5': '1Y Üst 1.5',
                'ht_under_1_5': '1Y Alt 1.5'
            }
        },
        'Tek/Çift': {
            items: ['odd', 'even'],
            names: {
                'odd': 'Tek',
                'even': 'Çift'
            }
        },
        'Ev Sahibi Toplam Gol': {
            items: ['home_over_0_5', 'home_under_0_5', 'home_over_1_5', 'home_under_1_5'],
            names: {
                'home_over_0_5': 'Ev >= 1 Gol',
                'home_under_0_5': 'Ev Gol Yok',
                'home_over_1_5': 'Ev >= 2 Gol',
                'home_under_1_5': 'Ev < 2 Gol'
            }
        },
        'Deplasman Toplam Gol': {
            items: ['away_over_0_5', 'away_under_0_5', 'away_over_1_5', 'away_under_1_5'],
            names: {
                'away_over_0_5': 'Dep >= 1 Gol',
                'away_under_0_5': 'Dep Gol Yok',
                'away_over_1_5': 'Dep >= 2 Gol',
                'away_under_1_5': 'Dep < 2 Gol'
            }
        },
        'İlk Gol': {
            items: ['first_goal_home', 'first_goal_away', 'first_goal_none'],
            names: {
                'first_goal_home': 'Ev Sahibi',
                'first_goal_away': 'Deplasman',
                'first_goal_none': 'Gol Olmaz'
            }
        },
        'Son Gol': {
            items: ['last_goal_home', 'last_goal_away', 'last_goal_none'],
            names: {
                'last_goal_home': 'Ev Sahibi',
                'last_goal_away': 'Deplasman',
                'last_goal_none': 'Gol Olmaz'
            }
        },
        'Handikap -1.5': {
            items: ['hc_1_minus_1_5', 'hc_2_plus_1_5'],
            names: {
                'hc_1_minus_1_5': 'Ev (-1.5)',
                'hc_2_plus_1_5': 'Dep (+1.5)'
            }
        },
        'Handikap -0.5': {
            items: ['hc_1_minus_0_5', 'hc_2_plus_0_5'],
            names: {
                'hc_1_minus_0_5': 'Ev (-0.5)',
                'hc_2_plus_0_5': 'Dep (+0.5)'
            }
        },
        'Handikap +0.5': {
            items: ['hc_1_plus_0_5', 'hc_2_minus_0_5'],
            names: {
                'hc_1_plus_0_5': 'Ev (+0.5)',
                'hc_2_minus_0_5': 'Dep (-0.5)'
            }
        }
    };
    
    // Tüm kategorileri render et
    for (const [categoryName, config] of Object.entries(categoryConfig)) {
        html += `<div class="odds-category">
                    <div class="odds-category-title">${categoryName}</div>
                    <div class="odds-category-content odds-grid">`;
        
        let hasOdds = false;
        
        for (const betType of config.items) {
            // Alternatif isimler dene (1x2 format gibi)
            let odd = null;
            if (match.odds && match.odds[betType] !== undefined) {
                odd = match.odds[betType];
            } else {
                // Alternatif formatları dene
                const altFormats = [
                    betType.replace(/_/g, '.'),
                    betType.replace(/_/g, ' '),
                    betType.toUpperCase(),
                    betType.toLowerCase(),
                    'opt_' + betType,
                ];
                
                for (const alt of altFormats) {
                    if (match.odds && match.odds[alt] !== undefined) {
                        odd = match.odds[alt];
                        break;
                    }
                }
            }
            
            if (odd !== null) {
                hasOdds = true;
                const label = config.names[betType] || betType;
                html += `
                    <div class="odd-item" data-match-id="${match.id}" data-odd-key="${betType}" onclick="addLiveBet('${match.id}', '${betType}', ${odd})">
                        <div class="odd-label">${label}</div>
                        <div class="odd-value">${odd.toFixed(2)}</div>
                    </div>
                `;
            }
        }
        
        // Eğer bu kategoride oran yoksa, boş kategoriyi gösterme
        if (!hasOdds) {
            html = html.replace(`<div class="odds-category">
                    <div class="odds-category-title">${categoryName}</div>
                    <div class="odds-category-content odds-grid">`, '');
        } else {
            html += `</div></div>`;
        }
    }
    
    // Hititbet'ten gelen diğer tüm oranları da göster
    if (match.odds) {
        const usedOdds = new Set();
        
        // Önceden kullanılan oranları kaydet
        for (const config of Object.values(categoryConfig)) {
            config.items.forEach(item => usedOdds.add(item));
        }
        
        // Kullanılmayan oranları "Diğer Seçenekler" kategorisinde göster
        const otherOdds = {};
        for (const [key, value] of Object.entries(match.odds)) {
            if (!usedOdds.has(key) && typeof value === 'number') {
                otherOdds[key] = value;
            }
        }
        
        if (Object.keys(otherOdds).length > 0) {
            html += `<div class="odds-category">
                        <div class="odds-category-title">Diğer Seçenekler (${Object.keys(otherOdds).length})</div>
                        <div class="odds-category-content odds-grid">`;
            
            for (const [key, odd] of Object.entries(otherOdds)) {
                html += `
                    <div class="odd-item" data-match-id="${match.id}" data-odd-key="${key}" onclick="addLiveBet('${match.id}', '${key}', ${odd})">
                        <div class="odd-label">${key}</div>
                        <div class="odd-value">${odd.toFixed(2)}</div>
                    </div>
                `;
            }
            
            html += `</div></div>`;
        }
    }
    
    html += `</div>`;
    
    contentEl.innerHTML = html;
}

function closeLiveMatchDetail() {
    const filterSection = document.getElementById('filterSection');
    const matchesSection = document.querySelector('.matches-section');
    const detailSection = document.getElementById('liveMatchDetailSection');
    
    if (detailSection) detailSection.style.display =  'none';
    if (filterSection) filterSection.style.display = 'block';
    if (matchesSection) matchesSection.style.display = 'block';
    
    currentSelectedMatch = null;
}

// ============================================
// YARDIMCI FONKSİYONLAR
// ============================================

function showMessage(message, type) {
    const existingMessage = document.querySelector('.message');
    if (existingMessage) existingMessage.remove();
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    // Favori mesajları için özel stil
    if (type === 'favorite') {
        messageDiv.style.cssText = `
            position: fixed;
            top: 50px;
            right: 20px;
            padding: 6px 12px;
            border-radius: 4px;
            color: white;
            font-weight: normal;
            font-size: 10px;
            z-index: 1000;
            background: #FF9800;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        `;
    } else {
        messageDiv.style.cssText = `
            position: fixed;
            top: 50px;
            right: 20px;
            padding: 10px 20px;
            border-radius: 5px;
            color: white;
            font-weight: bold;
            font-size: 12px;
            z-index: 1000;
            ${type === 'success' ? 'background: #4CAF50;' : 
              type === 'error' ? 'background: #f44336;' : 'background: #2196F3;'}
        `;
    }
    
    document.body.appendChild(messageDiv);
    
    // Favori mesajları daha kısa süre göster
    const timeout = type === 'favorite' ? 1500 : 3000;
    setTimeout(() => messageDiv.remove(), timeout);
}

function showComingSoon(sportName) {
    const matchesSection = document.querySelector('.matches-section');
    if (!matchesSection) return;
    
    matchesSection.innerHTML = `
        <div class="coming-soon-container">
            <div class="coming-soon-text">${sportName} - Pek Yakında</div>
        </div>
    `;
}

function addBet(matchName, betType, odd) {
    console.log('🎲 addBet çağrıldı:', matchName, betType, odd);
    console.log('📋 Mevcut bahisler:', currentBets.length);
    
    // Aynı bahis zaten varsa ekleme
    const existingBet = currentBets.find(b => 
        b.matchName === matchName && b.betType === betType
    );
    
    if (existingBet) {
        console.log('⚠️ Bahis zaten var');
        showMessage('Bu bahis zaten kuponda!', 'error');
        return;
    }
    
    // Yeni bahis ekle
    const bet = {
        id: betCounter++,
        matchName: matchName,
        betType: betType,
        odd: parseFloat(odd),
        timestamp: new Date().toISOString()
    };
    
    currentBets.push(bet);
    console.log('✅ Bahis eklendi! Toplam:', currentBets.length);
    console.log('📦 Bet objesi:', bet);
    
    updateBetSlip();
    showMessage(`${matchName} - ${betType} (${odd}) kupona eklendi!`, 'success');
    
    // Bahis seçildiğinde maç listesini yeniden render etme
    // Maçlarım bölümü otomatik güncelleme ile (10 saniye) güncellenecek
    // Bu sayede kullanıcı bahis seçerken maç listesi pozisyonu korunur
}

function updateBetSlip() {
    console.log('🔄 updateBetSlip çağrıldı, bahis sayısı:', currentBets.length);
    const betsList = document.getElementById('betsList');
    const betCount = document.getElementById('betCount');
    const totalOddsEl = document.getElementById('totalOdds');
    const totalAmountEl = document.getElementById('totalAmount');
    const potentialWinEl = document.getElementById('potentialWin');
    const confirmButton = document.getElementById('confirmButton');
    
    if (!betsList) {
        console.error('❌ betsList elementi bulunamadı!');
        return;
    }
    console.log('✅ betsList bulundu');
    
    // Bahis listesini güncelle
    if (currentBets.length === 0) {
        betsList.innerHTML = '<div class="empty-bets">Henüz bahis seçilmedi</div>';
        if (betCount) betCount.textContent = '0';
        if (totalOddsEl) totalOddsEl.textContent = '1.00';
        if (totalAmountEl) totalAmountEl.textContent = '0';
        if (potentialWinEl) potentialWinEl.textContent = '0.00';
        if (confirmButton) confirmButton.textContent = '✅ ONAYLA ( 0 )';
        return;
    }
    
    let html = '';
    currentBets.forEach(bet => {
        html += `
            <div class="bet-item" data-bet-id="${bet.id}">
                <div class="bet-match">${bet.matchName}</div>
                <div class="bet-details">
                    <span class="bet-type">${bet.betType}</span>
                    <span class="bet-odd">${bet.odd.toFixed(2)}</span>
                    <button class="btn-remove" onclick="removeBet(${bet.id})">×</button>
                </div>
            </div>
        `;
    });
    betsList.innerHTML = html;
    
    // Toplam oranı hesapla
    const totalOdds = currentBets.reduce((acc, bet) => acc * bet.odd, 1);
    
    // Miktar değerini al
    const betAmountInput = document.getElementById('betAmount');
    const betAmount = betAmountInput ? parseFloat(betAmountInput.value) || 0 : 0;
    
    // Potansiyel kazancı hesapla
    const potentialWin = totalOdds * betAmount;
    
    // Göster
    if (betCount) betCount.textContent = currentBets.length;
    if (totalOddsEl) totalOddsEl.textContent = totalOdds.toFixed(2);
    if (totalAmountEl) totalAmountEl.textContent = betAmount.toFixed(2);
    if (potentialWinEl) potentialWinEl.textContent = potentialWin.toFixed(2);
    if (confirmButton) confirmButton.textContent = `✅ ONAYLA ( ${currentBets.length} )`;
}

function removeBet(betId) {
    currentBets = currentBets.filter(b => b.id !== betId);
    updateBetSlip();
    showMessage('Bahis kupondan çıkarıldı', 'info');
    
    // Bahis çıkarıldığında maç listesini anında güncelleme
    // Otomatik güncelleme (10 saniye) ile Maçlarım bölümü güncellenecek
}

function clearBets() {
    if (currentBets.length === 0) {
        showMessage('Kupon zaten boş!', 'info');
        return;
    }
    
    if (confirm('Kuponu temizlemek istediğinize emin misiniz?')) {
        currentBets = [];
        updateBetSlip();
        showMessage('Kupon temizlendi', 'info');
        
        // Canlı bahis modundaysak Maçlarım bölümü güncelle
        const liveSection = document.getElementById('liveMatchesSection');
        if (liveSection && liveSection.style.display !== 'none') {
            displayLiveMatches();
        }
    }
}

function confirmBets() {
    if (currentBets.length === 0) {
        showMessage('Kuponda bahis yok!', 'error');
        return;
    }
    
    const betAmountInput = document.getElementById('betAmount');
    const betAmount = betAmountInput ? parseFloat(betAmountInput.value) || 0 : 0;
    
    if (betAmount <= 0) {
        showMessage('Lütfen bahis miktarını giriniz!', 'error');
        return;
    }
    
    // Toplam oranı hesapla
    const totalOdds = currentBets.reduce((acc, bet) => acc * bet.odd, 1);
    const potentialWin = totalOdds * betAmount;

    // Sanal TL bakiyesinden düş
    const username = localStorage.getItem('username') || currentUsername || 'Admin';
    const user = ensureUserExists(username);
    if (!user) {
        showMessage('Kullanıcı bulunamadı', 'error');
        return;
    }
    if (user.bakiye < betAmount) {
        showMessage('Yetersiz Sanal TL', 'error');
        return;
    }
    user.bakiye -= betAmount;
    persistUsersData();
    addHesapHareketi({ username, amount: betAmount, islemTipi: 'Kupon Bahisi', actor: username });
    updateBakiyeSanalTLUI(username);
    renderHesapHareketleriUI();
    
    // Kupon oluştur
    const coupon = {
        id: 'C' + Date.now(),
        date: new Date().toISOString(),
        bets: [...currentBets],
        totalOdds: totalOdds,
        betAmount: betAmount,
        potentialWin: potentialWin,
        status: 'pending', // pending, won, lost
        username: localStorage.getItem('username') || 'Misafir'
    };
    
    // localStorage'a kaydet
    try {
        let coupons = JSON.parse(localStorage.getItem('coupons') || '[]');
        coupons.unshift(coupon); // En yenisi başta
        localStorage.setItem('coupons', JSON.stringify(coupons));
        console.log('✅ Kupon kaydedildi:', coupon.id);
        console.log('📦 Toplam kupon sayısı:', coupons.length);
    } catch (error) {
        console.error('❌ Kupon kaydetme hatası:', error);
        showMessage('Kupon kaydedilemedi!', 'error');
        return;
    }
    
    // Onay mesajını göster
    showMessage('Kupon Onaylandı', 'success');
    
    // Kuponu temizle
    currentBets = [];
    if (betAmountInput) betAmountInput.value = '';
    
    // UI'ı sessizce güncelle (mesaj göstermeden)
    const betsList = document.getElementById('betsList');
    const betCount = document.getElementById('betCount');
    const totalOddsEl = document.getElementById('totalOdds');
    const totalAmountEl = document.getElementById('totalAmount');
    const potentialWinEl = document.getElementById('potentialWin');
    const confirmButton = document.getElementById('confirmButton');
    
    if (betsList) betsList.innerHTML = '<div class="empty-bets">Henüz bahis seçilmedi</div>';
    if (totalOddsEl) totalOddsEl.textContent = '1.00';
    if (totalAmountEl) totalAmountEl.textContent = '0.00';
    if (potentialWinEl) potentialWinEl.textContent = '0.00';
    if (confirmButton) confirmButton.textContent = '✅ ONAYLA ( 0 )';
    
    // Canlı bahis modundaysak Maçlarım bölümü güncelle
    const liveSection = document.getElementById('liveMatchesSection');
    if (liveSection && liveSection.style.display !== 'none') {
        displayLiveMatches();
    }
}

// ============================================
// GLOBAL FONKSİYONLAR
// ============================================

console.log('🌍 Global fonksiyonlar window objesine atanıyor...');

window.selectSportTab = selectSportTab;
window.toggleLiveMatchOdds = toggleLiveMatchOdds;
window.addLiveBet = addLiveBet;
window.showLiveMatchDetail = showLiveMatchDetail;
window.closeLiveMatchDetail = closeLiveMatchDetail;
window.loadLiveMatches = loadLiveMatches;
window.loadPreMatches = loadPreMatches;
window.displayPreMatches = displayPreMatches;
window.searchLiveMatches = searchLiveMatches;
window.clearLiveSearch = clearLiveSearch;
window.toggleAllMatches = toggleAllMatches;
window.toggleFavorite = toggleFavorite;
window.addBet = addBet;
window.removeBet = removeBet;
window.clearBets = clearBets;
window.confirmBets = confirmBets;
window.showMessage = showMessage;
window.addSanalTLRequest = addSanalTLRequest;
window.renderHesapHareketleriUI = renderHesapHareketleriUI;

console.log('✅ Tüm fonksiyonlar window objesine eklendi');
console.log('✅ window.addBet:', typeof window.addBet);
console.log('✅ window.addLiveBet:', typeof window.addLiveBet);
console.log('✅ window.selectSportTab:', typeof window.selectSportTab);

// ============================================
// SAYFA YÜKLENDİĞİNDE
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOMContentLoaded');
    console.log('🔧 JavaScript çalışıyor!');
    
    // Test mesajı - JavaScript yüklendiğini doğrula
    setTimeout(() => {
        console.log('⚡ 1 saniye sonra - JS aktif');
    }, 1000);
    
    // Giriş kontrolü
    const agreementAccepted = localStorage.getItem('agreement_accepted');
    const userLoggedIn = localStorage.getItem('user_logged_in');
    
    if (agreementAccepted !== 'true') {
        alert('Önce sözleşmeyi kabul etmeniz gerekiyor!');
        window.location.href = 'index.html';
        return;
    }
    
    if (userLoggedIn !== 'true') {
        alert('Önce giriş yapmanız gerekiyor!');
        window.location.href = 'login.html';
        return;
    }
    
    loadSanalTLState();

    const username = localStorage.getItem('username') || 'Admin';
    currentUsername = username;
    ensureUserExists(username);

    const elements = document.querySelectorAll('.current-username, .mobile-username');
    elements.forEach(el => el.textContent = username);
    updateBakiyeSanalTLUI(username);
    renderHesapHareketleriUI();
    setupHesapHareketleriUI();
    
    // Bahis miktarı değiştiğinde potansiyel kazancı güncelle
    const betAmountInput = document.getElementById('betAmount');
    if (betAmountInput) {
        betAmountInput.addEventListener('input', updateBetSlip);
    }
    
    // Filtreleme event listener'larını kur
    setupFilterListeners();
    
    // Sidebar menü click event'lerini kur
    setupSidebarMenuListeners();
    
    // Kullanıcıya göre kupon verilerini ayarla
    updateCouponDataForUser(username || 'Admin');
    
    // NOT: İlk sayfa yüklemesi initializeWebSocket içinde yapılıyor
    // localStorage'dan son aktif sayfa/sekme okunup yükleniyor
    
    console.log('✅ Sayfa hazır');
    console.log('🎲 addBet fonksiyonu:', typeof window.addBet);
    console.log('🎯 addLiveBet fonksiyonu:', typeof window.addLiveBet);
});

// ============================================
// KUPON YÖNETİMİ FONKSİYONLARI
// ============================================

function setupSidebarMenuListeners() {
    const navItems = document.querySelectorAll('.nav-item[data-target]');
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            // Tüm nav-item'lardan active class'ını kaldır
            navItems.forEach(navItem => navItem.classList.remove('active'));
            // Tıklanan item'a active class ekle
            this.classList.add('active');
            
            const target = this.getAttribute('data-target');
            handleSidebarMenuClick(target, this.textContent);
        });
    });
}

function handleSidebarMenuClick(target, menuText) {
    console.log('📋 Menü tıklandı:', target, menuText);
    
    // Seçilen sidebar sayfasını localStorage'a kaydet
    localStorage.setItem('lastActiveSidebarPage', target);
    localStorage.setItem('lastActiveSidebarText', menuText);
    // Sport tab seçimini temizle (sidebar sayfasındayız)
    localStorage.removeItem('lastActiveTab');
    
    // Sport tab'lardan active class'ını kaldır
    const sportTabs = document.querySelectorAll('.sport-tab');
    sportTabs.forEach(tab => tab.classList.remove('active'));

    // Tüm bölümleri gizle
    const filterSection = document.getElementById('filterSection');
    const matchesSection = document.querySelector('.matches-section');
    const liveSection = document.getElementById('liveMatchDetailSection');
    const kuponSection = document.getElementById('kuponYonetimSection');
    const rightSidebar = document.querySelector('.right-sidebar');
    const mod2Section = document.getElementById('kuponlarMod2Section');
    const hesapSection = document.getElementById('hesapHareketleriSection');
    const hh2Section = document.getElementById('hesapHareketleri2Section');
    const sifreDegistirSection = document.getElementById('sifreDegistirSection');
    const gelenKutusuSection = document.getElementById('gelenKutusuSection');
    const liveMatchesSection = document.getElementById('liveMatchesSection'); // Sol sidebar canlı maçlar
    const raporDetaySection = document.getElementById('raporDetaySection');
    const raporDetayGunlukSection = document.getElementById('raporDetayGunlukSection');
    const bayiCopKutusuSection = document.getElementById('bayiCopKutusuSection');
    const hesabimSection = document.getElementById('hesabimSection');

    // Mod 2 bölümü her menü tıklamasında kesinlikle gizlensin
    if (mod2Section) mod2Section.style.display = 'none';
    if (hesapSection) hesapSection.style.display = 'none';
    if (hh2Section) hh2Section.style.display = 'none';
    if (sifreDegistirSection) sifreDegistirSection.style.display = 'none';
    if (gelenKutusuSection) gelenKutusuSection.style.display = 'none';
    if (raporDetaySection) raporDetaySection.style.display = 'none';
    if (raporDetayGunlukSection) raporDetayGunlukSection.style.display = 'none';
    if (bayiCopKutusuSection) bayiCopKutusuSection.style.display = 'none';
    if (hesabimSection) hesabimSection.style.display = 'none';

    if (filterSection) filterSection.style.display = 'none';
    if (matchesSection) matchesSection.style.display = 'none';
    if (liveSection) liveSection.style.display = 'none';
    if (kuponSection) kuponSection.style.display = 'none';
    if (liveMatchesSection) liveMatchesSection.style.display = 'none'; // Canlı maçlar bölümü gizle
    
    // Sol sidebar menülerini göster (normalMenuSection)
    const normalMenuSection = document.getElementById('normalMenuSection');
    if (normalMenuSection) normalMenuSection.style.display = 'block';

    // Sağ sidebar'ı gizle (sadece Canlı Bahis ve Futbol'da göster)
    if (rightSidebar) rightSidebar.style.display = 'none';

    // Kuponlar Mod 2 için özel render
    if (target === 'kuponlar-mod2') {
        if (mod2Section) mod2Section.style.display = 'block';
        renderKuponlarMod2_v2();
        setupKuponMod2Listeners_v2();
        return;
    }
    // Diğer kupon menüleri
    if (target === 'kuponlar-mod1' || target === 'kazanan-kuponlar' || target === 'devam-eden-kuponlar') {
        showKuponYonetim(target, menuText);
    } else if (target === 'hesap-hareketleri1') {
        if (hesapSection) {
            hesapSection.style.display = 'block';
            renderHesapHareketleriUI();
        }
        return;
    } else if (target === 'hesap-hareketleri2') {
        const hh2Section = document.getElementById('hesapHareketleri2Section');
        if (hh2Section) {
            hh2Section.style.display = 'block';
            initHH2();
        }
        return;
    } else if (target === 'rapor-detay') {
        const raporSection = document.getElementById('raporDetaySection');
        if (raporSection) {
            raporSection.style.display = 'block';
            initRaporDetay();
        }
        return;
    } else if (target === 'sifre-degistir') {
        const sifreSection = document.getElementById('sifreDegistirSection');
        if (sifreSection) {
            sifreSection.style.display = 'block';
            initSifreDegistir();
        }
        return;
    } else if (target === 'gelen-kutusu') {
        const inboxSection = document.getElementById('gelenKutusuSection');
        if (inboxSection) {
            inboxSection.style.display = 'block';
            initGelenKutusu();
        }
        return;
    } else if (target === 'rapor-detay-gunluk') {
        const rdgSection = document.getElementById('raporDetayGunlukSection');
        if (rdgSection) {
            rdgSection.style.display = 'block';
            initRaporDetayGunluk();
        }
        return;
    } else if (target === 'bayi-cop-kutusu') {
        const bckSection = document.getElementById('bayiCopKutusuSection');
        if (bckSection) {
            bckSection.style.display = 'block';
            initBayiCopKutusu();
        }
        return;
    } else if (target === 'hesabim') {
        const accSection = document.getElementById('hesabimSection');
        if (accSection) {
            accSection.style.display = 'block';
            initHesabim();
        }
        return;
    } else {
        // Diğer menüler için "Pek Yakında" göster
        if (matchesSection) {
            matchesSection.style.display = 'block';
            matchesSection.innerHTML = `
                <div class="coming-soon-container">
                    <div class="coming-soon-text">${menuText} - Pek Yakında</div>
                </div>
            `;
        }
    }
}

function showKuponYonetim(target, title) {
    const kuponSection = document.getElementById('kuponYonetimSection');
    const kuponTitle = document.getElementById('kuponSectionTitle');
    
    if (!kuponSection) return;
    
    kuponSection.style.display = 'block';
    if (kuponTitle) kuponTitle.textContent = title;
    
    // Kuponları filtrele
    let filteredCoupons = couponsData;
    
    switch(target) {
        case 'kazanan-kuponlar':
            filteredCoupons = couponsData.filter(c => c.durum === 'kazanan');
            break;
        case 'devam-eden-kuponlar':
            filteredCoupons = couponsData.filter(c => c.durum === 'devam');
            break;
        // 'kuponlar-mod1' ve 'kuponlar-mod2' için tüm kuponları göster
    }
    
    renderKuponlar(filteredCoupons);
}

function renderKuponlar(coupons) {
    const tableBody = document.getElementById('kuponTableBody');
    if (!tableBody) return;
    
    // Tarihe göre sırala (en yeni en üstte)
    coupons.sort((a,  b) => {
        const dateA = parseKuponDate(a.tarih);
        const dateB = parseKuponDate(b.tarih);
        return dateB - dateA;
    });
    
    // İstatistikleri hesapla
    let totalCount = coupons.length;
    let totalAmount = 0;
    let wonCount = 0;
    let wonAmount = 0;
    let lostCount = 0;
    let lostAmount = 0;
    let openCount = 0;
    let openAmount = 0;
    let cancelledCount = 0;
    
    coupons.forEach(coupon => {
        totalAmount += coupon.yatirilan;
        
        switch(coupon.durum) {
            case 'kazanan':
                wonCount++;
                wonAmount += coupon.kazanc;
                break;
            case 'kaybeden':
                lostCount++;
                lostAmount += coupon.yatirilan;
                break;
            case 'devam':
                openCount++;
                openAmount += coupon.yatirilan;
                break;
            case 'iptal':
                cancelledCount++;
                break;
        }
    });
    
    const netProfit = wonAmount - lostAmount;
    
    // İstatistikleri güncelle
    document.getElementById('totalCouponsCount').textContent = totalCount;
    document.getElementById('totalCouponsAmount').textContent = totalAmount.toFixed(2);
    document.getElementById('wonCouponsCount').textContent = wonCount;
    document.getElementById('wonCouponsAmount').textContent = wonAmount.toFixed(2);
    document.getElementById('lostCouponsCount').textContent = lostCount;
    document.getElementById('lostCouponsAmount').textContent = lostAmount.toFixed(2);
    document.getElementById('openCouponsCount').textContent = openCount;
    document.getElementById('openCouponsAmount').textContent = openAmount.toFixed(2);
    document.getElementById('cancelledCouponsCount').textContent = cancelledCount;
    document.getElementById('netProfit').textContent = netProfit.toFixed(2);
    
    // Tabloyu doldur
    let html = '';
    coupons.forEach(coupon => {
        let rowClass = '';
        let durumText = '';
        
        switch(coupon.durum) {
            case 'kazanan':
                rowClass = 'kupon-row-kazanan';
                durumText = 'KAZANAN';
                break;
            case 'kaybeden':
                rowClass = 'kupon-row-kaybeden';
                durumText = 'KAYBEDEN';
                break;
            case 'devam':
                rowClass = 'kupon-row-devam';
                durumText = 'DEVAM';
                break;
            case 'iptal':
                rowClass = 'kupon-row-iptal';
                durumText = 'İPTAL';
                break;
        }
        
        html += `
            <tr class="${rowClass}">
                <td>${coupon.kod}</td>
                <td>${coupon.webId}</td>
                <td>${coupon.bayi}</td>
                <td>${coupon.sahibi}</td>
                <td>${coupon.tarih}</td>
                <td>${coupon.macSayisi}</td>
                <td>${coupon.yatirilan.toFixed(2)}</td>
                <td>${coupon.oran.toFixed(2)}</td>
                <td>${coupon.kazanc.toFixed(2)}</td>
                <td class="durum-${coupon.durum}">${durumText}</td>
            </tr>
        `;
    });
    
    tableBody.innerHTML = html;
}

function parseKuponDate(dateStr) {
    // "10-02-2026 08:30" formatını Date objesine çevir
    const parts = dateStr.split(' ');
    const dateParts = parts[0].split('-');
    const timeParts = parts[1].split(':');
    return new Date(
        parseInt(dateParts[2]), // yıl
        parseInt(dateParts[1]) - 1, // ay (0-indexed)
        parseInt(dateParts[0]), // gün
        parseInt(timeParts[0]), // saat
        parseInt(timeParts[1]) // dakika
    );
}

function clearKuponFilters() {
    document.getElementById('filterKod').value = '';
    document.getElementById('filterTarih').value = '';
    document.getElementById('filterCanli').value = 'hepsi';
    document.getElementById('filterDurum').value = 'hepsi';
    applyKuponFilters();
}

function applyKuponFilters() {
   const kodFilter = document.getElementById('filterKod').value.toLowerCase();
    const tarihFilter = document.getElementById('filterTarih').value;
    const canliFilter = document.getElementById('filterCanli').value;
    const durumFilter = document.getElementById('filterDurum').value;
    
    let filtered = couponsData;
    
    // Kod filtresi
    if (kodFilter) {
        filtered = filtered.filter(c => c.kod.toLowerCase().includes(kodFilter));
    }
    
    // Tarih filtresi
    if (tarihFilter) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const daysAgo = parseInt(tarihFilter);
        const filterDate = new Date(today);
        filterDate.setDate(today.getDate() - daysAgo);
        
        filtered = filtered.filter(c => {
            const couponDate = parseKuponDate(c.tarih);
            return couponDate >= filterDate;
        });
    }
    
    // Canlı filtresi
    if (canliFilter && canliFilter !== 'hepsi') {
        filtered = filtered.filter(c => c.tip === canliFilter);
    }
    
    // Durum filtresi
    if (durumFilter && durumFilter !== 'hepsi') {
        filtered = filtered.filter(c => c.durum === durumFilter);
    }
    
    renderKuponlar(filtered);
}

window.clearKuponFilters = clearKuponFilters;
window.applyKuponFilters = applyKuponFilters;

// ============================================
// EK BAHİS SEÇENEKLERİ TOGGLE
// ============================================

function toggleExtraOdds(rowId) {
    const extraRow = document.getElementById(rowId);
    const btn = event.target;
    
    if (!extraRow) return;
    
    if (extraRow.style.display === 'none' || !extraRow.style.display) {
        extraRow.style.display = 'table-row';
        btn.classList.add('active');
    } else {
        extraRow.style.display = 'none';
        btn.classList.remove('active');
    }
}

window.toggleExtraOdds = toggleExtraOdds;

// ============================================
// RAPOR DETAY - İSTATİSTİK MERKEZİ FONKSİYONLARI
// ============================================

let raporFilteredData = [];
let raporCurrentPage = 1;
let raporPageSize = 25;

// Rapor Detay'ı başlat
function initRaporDetay() {
    console.log('📊 Rapor Detay başlatılıyor...');
    
    // Tarihleri bugüne ayarla
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);
    
    const startDateEl = document.getElementById('raporStartDate');
    const endDateEl = document.getElementById('raporEndDate');
    
    if (startDateEl) startDateEl.value = formatDateInput(weekAgo);
    if (endDateEl) endDateEl.value = formatDateInput(today);
    
    // Kullanıcı ve bayi listelerini doldur
    populateUserBayiFilters();
    
    // İlk veriyi yükle
    applyRaporFilters();
}

function formatDateInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function populateUserBayiFilters() {
    const userSelect = document.getElementById('raporUserFilter');
    const bayiSelect = document.getElementById('raporBayiFilter');
    
    // Benzersiz kullanıcılar ve bayiler
    const users = [...new Set(couponsData.map(c => c.sahibi))];
    const bayiler = [...new Set(couponsData.map(c => c.bayi))];
    
    if (userSelect) {
        userSelect.innerHTML = '<option value="">Tüm Kullanıcılar</option>';
        users.forEach(user => {
            userSelect.innerHTML += `<option value="${user}">${user}</option>`;
        });
    }
    
    if (bayiSelect) {
        bayiSelect.innerHTML = '<option value="">Tüm Bayiler</option>';
        bayiler.forEach(bayi => {
            bayiSelect.innerHTML += `<option value="${bayi}">${bayi}</option>`;
        });
    }
}

function setRaporDateRange(range) {
    const today = new Date();
    const startDateEl = document.getElementById('raporStartDate');
    const endDateEl = document.getElementById('raporEndDate');
    
    let startDate = new Date(today);
    
    switch(range) {
        case 'today':
            // Bugün
            break;
        case 'week':
            startDate.setDate(today.getDate() - 7);
            break;
        case 'month':
            startDate.setMonth(today.getMonth() - 1);
            break;
        case 'all':
            startDate = new Date('2020-01-01');
            break;
    }
    
    if (startDateEl) startDateEl.value = formatDateInput(startDate);
    if (endDateEl) endDateEl.value = formatDateInput(today);
    
    // Quick butonları güncelle
    document.querySelectorAll('.quick-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    applyRaporFilters();
}

function applyRaporFilters() {
    console.log('🔍 Filtreler uygulanıyor...');
    
    const startDate = document.getElementById('raporStartDate')?.value;
    const endDate = document.getElementById('raporEndDate')?.value;
    const userFilter = document.getElementById('raporUserFilter')?.value;
    const bayiFilter = document.getElementById('raporBayiFilter')?.value;
    const sortBy = document.getElementById('raporSortBy')?.value || 'tarih-desc';
    
    // Durum filtresi
    const showKazanan = document.getElementById('filterKazanan')?.checked ?? true;
    const showKaybeden = document.getElementById('filterKaybeden')?.checked ?? true;
    const showDevam = document.getElementById('filterDevam')?.checked ?? true;
    const showIptal = document.getElementById('filterIptal')?.checked ?? true;
    
    // Tip filtresi
    const showNormal = document.getElementById('filterNormal')?.checked ?? true;
    const showCanli = document.getElementById('filterCanli')?.checked ?? true;
    const showKombine = document.getElementById('filterKombine')?.checked ?? true;
    
    // Veriyi filtrele
    raporFilteredData = couponsData.filter(kupon => {
        // Tarih filtresi
        if (startDate || endDate) {
            const kuponDate = parseKuponDateForFilter(kupon.tarih);
            if (startDate && kuponDate < new Date(startDate)) return false;
            if (endDate) {
                const endDateObj = new Date(endDate);
                endDateObj.setHours(23, 59, 59);
                if (kuponDate > endDateObj) return false;
            }
        }
        
        // Kullanıcı filtresi
        if (userFilter && kupon.sahibi !== userFilter) return false;
        
        // Bayi filtresi
        if (bayiFilter && kupon.bayi !== bayiFilter) return false;
        
        // Durum filtresi
        if (!showKazanan && kupon.durum === 'kazanan') return false;
        if (!showKaybeden && kupon.durum === 'kaybeden') return false;
        if (!showDevam && kupon.durum === 'devam') return false;
        if (!showIptal && kupon.durum === 'iptal') return false;
        
        // Tip filtresi
        if (!showNormal && kupon.tip === 'normal') return false;
        if (!showCanli && kupon.tip === 'canli') return false;
        if (!showKombine && kupon.tip === 'kombine') return false;
        
        return true;
    });
    
    // Sıralama
    raporFilteredData = sortRaporData(raporFilteredData, sortBy);
    
    // Sayfayı sıfırla
    raporCurrentPage = 1;
    
    // UI güncelle
    updateRaporSummary();
    updateRaporCharts();
    updateRaporTables();
    updateRaporDetailTable();
    updateRaporPerformance();
}

function parseKuponDateForFilter(tarihStr) {
    // "10-02-2026 16:30" formatını parse et
    const parts = tarihStr.split(' ');
    const dateParts = parts[0].split('-');
    const timeParts = parts[1] ? parts[1].split(':') : ['00', '00'];
    
    return new Date(
        parseInt(dateParts[2]), // yıl
        parseInt(dateParts[1]) - 1, // ay (0-indexed)
        parseInt(dateParts[0]), // gün
        parseInt(timeParts[0]), // saat
        parseInt(timeParts[1]) // dakika
    );
}

function sortRaporData(data, sortBy) {
    return [...data].sort((a, b) => {
        switch(sortBy) {
            case 'tarih-desc':
                return parseKuponDateForFilter(b.tarih) - parseKuponDateForFilter(a.tarih);
            case 'tarih-asc':
                return parseKuponDateForFilter(a.tarih) - parseKuponDateForFilter(b.tarih);
            case 'yatirilan-desc':
                return b.yatirilan - a.yatirilan;
            case 'yatirilan-asc':
                return a.yatirilan - b.yatirilan;
            case 'kazanc-desc':
                return b.kazanc - a.kazanc;
            case 'oran-desc':
                return b.oran - a.oran;
            default:
                return 0;
        }
    });
}

function updateRaporSummary() {
    const data = raporFilteredData;
    
    const totalKupon = data.length;
    const totalYatirilan = data.reduce((sum, k) => sum + k.yatirilan, 0);
    const totalKazanc = data.reduce((sum, k) => sum + k.kazanc, 0);
    const netKar = totalKazanc - totalYatirilan;
    const kazananCount = data.filter(k => k.durum === 'kazanan').length;
    const basariOrani = totalKupon > 0 ? ((kazananCount / totalKupon) * 100).toFixed(1) : 0;
    const ortOran = totalKupon > 0 ? (data.reduce((sum, k) => sum + k.oran, 0) / totalKupon).toFixed(2) : 0;
    
    // UI güncelle
    const setEl = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    
    setEl('raporTotalKupon', totalKupon);
    setEl('raporTotalYatirilan', totalYatirilan.toLocaleString('tr-TR') + ' ₺');
    setEl('raporTotalKazanc', totalKazanc.toLocaleString('tr-TR') + ' ₺');
    
    const netEl = document.getElementById('raporNetKar');
    if (netEl) {
        netEl.textContent = (netKar >= 0 ? '+' : '') + netKar.toLocaleString('tr-TR') + ' ₺';
        netEl.style.color = netKar >= 0 ? '#2ecc71' : '#e74c3c';
    }
    
    setEl('raporBasariOrani', basariOrani + '%');
    setEl('raporOrtOran', ortOran);
}

function updateRaporCharts() {
    const data = raporFilteredData;
    
    // Durum sayıları
    const kazanan = data.filter(k => k.durum === 'kazanan').length;
    const kaybeden = data.filter(k => k.durum === 'kaybeden').length;
    const devam = data.filter(k => k.durum === 'devam').length;
    const iptal = data.filter(k => k.durum === 'iptal').length;
    const total = kazanan + kaybeden + devam + iptal;
    
    // Legend güncelle
    const setLegend = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    
    setLegend('legendKazanan', kazanan);
    setLegend('legendKaybeden', kaybeden);
    setLegend('legendDevam', devam);
    setLegend('legendIptal', iptal);
    
    // Pasta grafik güncelle (CSS conic-gradient)
    const pieChart = document.getElementById('durumPieChart');
    if (pieChart && total > 0) {
        const kazananDeg = (kazanan / total) * 360;
        const kaybedenDeg = (kaybeden / total) * 360;
        const devamDeg = (devam / total) * 360;
        const iptalDeg = (iptal / total) * 360;
        
        pieChart.style.background = `conic-gradient(
            #2ecc71 0deg ${kazananDeg}deg,
            #e74c3c ${kazananDeg}deg ${kazananDeg + kaybedenDeg}deg,
            #f1c40f ${kazananDeg + kaybedenDeg}deg ${kazananDeg + kaybedenDeg + devamDeg}deg,
            #95a5a6 ${kazananDeg + kaybedenDeg + devamDeg}deg 360deg
        )`;
    }
    
    // Bahis tipi bar grafik
    const normalCount = data.filter(k => k.tip === 'normal').length;
    const canliCount = data.filter(k => k.tip === 'canli').length;
    const kombineCount = data.filter(k => k.tip === 'kombine').length;
    const maxTip = Math.max(normalCount, canliCount, kombineCount, 1);
    
    const setBar = (id, val, max) => {
        const el = document.getElementById(id);
        if (el) el.style.width = (val / max * 100) + '%';
    };
    
    setBar('barFillNormal', normalCount, maxTip);
    setBar('barFillCanli', canliCount, maxTip);
    setBar('barFillKombine', kombineCount, maxTip);
    
    const setBarVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    
    setBarVal('barValueNormal', normalCount);
    setBarVal('barValueCanli', canliCount);
    setBarVal('barValueKombine', kombineCount);
    
    // Trend grafik (son 7 gün)
    updateTrendChart();
}

function updateTrendChart() {
    const trendChart = document.getElementById('trendChart');
    if (!trendChart) return;
    
    const today = new Date();
    const days = [];
    const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    
    // Son 7 günün verilerini hesapla
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);
        const dateStr = formatDateInput(date);
        
        const dayData = raporFilteredData.filter(k => {
            const kDate = parseKuponDateForFilter(k.tarih);
            return formatDateInput(kDate) === dateStr;
        });
        
        days.push({
            label: dayNames[date.getDay()],
            count: dayData.length,
            amount: dayData.reduce((sum, k) => sum + k.yatirilan, 0)
        });
    }
    
    const maxCount = Math.max(...days.map(d => d.count), 1);
    
    trendChart.innerHTML = days.map(day => `
        <div class="trend-bar" 
             style="height: ${(day.count / maxCount) * 100}%"
             data-label="${day.label}"
             data-value="${day.count}">
        </div>
    `).join('');
}

function updateRaporTables() {
    // Kullanıcı bazlı istatistik
    const userStats = {};
    raporFilteredData.forEach(k => {
        if (!userStats[k.sahibi]) {
            userStats[k.sahibi] = { kupon: 0, yatirilan: 0, kazanc: 0, kazanan: 0 };
        }
        userStats[k.sahibi].kupon++;
        userStats[k.sahibi].yatirilan += k.yatirilan;
        userStats[k.sahibi].kazanc += k.kazanc;
        if (k.durum === 'kazanan') userStats[k.sahibi].kazanan++;
    });
    
    const userTable = document.getElementById('raporUserTable');
    if (userTable) {
        userTable.innerHTML = Object.entries(userStats).map(([user, stats]) => {
            const net = stats.kazanc - stats.yatirilan;
            const basari = stats.kupon > 0 ? ((stats.kazanan / stats.kupon) * 100).toFixed(1) : 0;
            return `
                <tr>
                    <td>${user}</td>
                    <td>${stats.kupon}</td>
                    <td>${stats.yatirilan.toLocaleString('tr-TR')} ₺</td>
                    <td>${stats.kazanc.toLocaleString('tr-TR')} ₺</td>
                    <td style="color: ${net >= 0 ? '#2ecc71' : '#e74c3c'}">${net >= 0 ? '+' : ''}${net.toLocaleString('tr-TR')} ₺</td>
                    <td>${basari}%</td>
                </tr>
            `;
        }).join('') || '<tr><td colspan="6" style="text-align:center;color:#888;">Veri bulunamadı</td></tr>';
    }
    
    // Bayi bazlı istatistik
    const bayiStats = {};
    raporFilteredData.forEach(k => {
        if (!bayiStats[k.bayi]) {
            bayiStats[k.bayi] = { kupon: 0, yatirilan: 0, kazanc: 0, kazanan: 0 };
        }
        bayiStats[k.bayi].kupon++;
        bayiStats[k.bayi].yatirilan += k.yatirilan;
        bayiStats[k.bayi].kazanc += k.kazanc;
        if (k.durum === 'kazanan') bayiStats[k.bayi].kazanan++;
    });
    
    const bayiTable = document.getElementById('raporBayiTable');
    if (bayiTable) {
        bayiTable.innerHTML = Object.entries(bayiStats).map(([bayi, stats]) => {
            const net = stats.kazanc - stats.yatirilan;
            const basari = stats.kupon > 0 ? ((stats.kazanan / stats.kupon) * 100).toFixed(1) : 0;
            return `
                <tr>
                    <td>${bayi}</td>
                    <td>${stats.kupon}</td>
                    <td>${stats.yatirilan.toLocaleString('tr-TR')} ₺</td>
                    <td>${stats.kazanc.toLocaleString('tr-TR')} ₺</td>
                    <td style="color: ${net >= 0 ? '#2ecc71' : '#e74c3c'}">${net >= 0 ? '+' : ''}${net.toLocaleString('tr-TR')} ₺</td>
                    <td>${basari}%</td>
                </tr>
            `;
        }).join('') || '<tr><td colspan="6" style="text-align:center;color:#888;">Veri bulunamadı</td></tr>';
    }
}

function updateRaporPerformance() {
    const data = raporFilteredData;
    
    // En yüksek kazanç
    const bestWin = data.filter(k => k.kazanc > 0).sort((a, b) => b.kazanc - a.kazanc)[0];
    const bestWinEl = document.getElementById('bestWinContent');
    if (bestWinEl) {
        bestWinEl.innerHTML = bestWin 
            ? `${bestWin.kazanc.toLocaleString('tr-TR')} ₺<br><small style="color:#888">${bestWin.kod}</small>`
            : '-';
    }
    
    // En yüksek oran
    const bestOran = [...data].sort((a, b) => b.oran - a.oran)[0];
    const bestOranEl = document.getElementById('bestOranContent');
    if (bestOranEl) {
        bestOranEl.innerHTML = bestOran 
            ? `${bestOran.oran.toFixed(2)}<br><small style="color:#888">${bestOran.kod}</small>`
            : '-';
    }
    
    // En çok maç
    const mostMatch = [...data].sort((a, b) => b.macSayisi - a.macSayisi)[0];
    const mostMatchEl = document.getElementById('mostMatchContent');
    if (mostMatchEl) {
        mostMatchEl.innerHTML = mostMatch 
            ? `${mostMatch.macSayisi} maç<br><small style="color:#888">${mostMatch.kod}</small>`
            : '-';
    }
    
    // En yüksek yatırım
    const highestBet = [...data].sort((a, b) => b.yatirilan - a.yatirilan)[0];
    const highestBetEl = document.getElementById('highestBetContent');
    if (highestBetEl) {
        highestBetEl.innerHTML = highestBet 
            ? `${highestBet.yatirilan.toLocaleString('tr-TR')} ₺<br><small style="color:#888">${highestBet.kod}</small>`
            : '-';
    }
}

function updateRaporDetailTable() {
    const startIdx = (raporCurrentPage - 1) * raporPageSize;
    const endIdx = startIdx + raporPageSize;
    const pageData = raporFilteredData.slice(startIdx, endIdx);
    const totalPages = Math.ceil(raporFilteredData.length / raporPageSize) || 1;
    
    const tableBody = document.getElementById('raporDetailTable');
    if (tableBody) {
        tableBody.innerHTML = pageData.map(k => `
            <tr>
                <td>${k.kod}</td>
                <td>${k.webId}</td>
                <td>${k.tarih}</td>
                <td>${k.sahibi}</td>
                <td>${k.bayi}</td>
                <td><span class="tip-badge ${k.tip}">${k.tip}</span></td>
                <td>${k.macSayisi}</td>
                <td>${k.yatirilan.toLocaleString('tr-TR')} ₺</td>
                <td>${k.oran.toFixed(2)}</td>
                <td>${k.kazanc > 0 ? k.kazanc.toLocaleString('tr-TR') + ' ₺' : '-'}</td>
                <td><span class="status-badge ${k.durum}">${k.durum}</span></td>
            </tr>
        `).join('') || '<tr><td colspan="11" style="text-align:center;color:#888;">Filtrelere uygun kupon bulunamadı</td></tr>';
    }
    
    // Sayfa bilgisi güncelle
    const setEl = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    
    setEl('filteredCount', raporFilteredData.length);
    setEl('raporCurrentPage', raporCurrentPage);
    setEl('raporTotalPages', totalPages);
}

function raporPrevPage() {
    if (raporCurrentPage > 1) {
        raporCurrentPage--;
        updateRaporDetailTable();
    }
}

function raporNextPage() {
    const totalPages = Math.ceil(raporFilteredData.length / raporPageSize) || 1;
    if (raporCurrentPage < totalPages) {
        raporCurrentPage++;
        updateRaporDetailTable();
    }
}

function changeRaporPageSize() {
    const select = document.getElementById('raporPageSize');
    if (select) {
        raporPageSize = parseInt(select.value);
        raporCurrentPage = 1;
        updateRaporDetailTable();
    }
}

function refreshRaporData() {
    showMessage('Veriler yenileniyor...', 'info');
    setTimeout(() => {
        applyRaporFilters();
        showMessage('Veriler güncellendi!', 'success');
    }, 500);
}

function exportRaporPDF() {
    showMessage('PDF export özelliği yakında eklenecek...', 'info');
}

function exportRaporExcel() {
    showMessage('Excel export özelliği yakında eklenecek...', 'info');
}

// Global fonksiyonları window'a ekle
window.initRaporDetay = initRaporDetay;
window.setRaporDateRange = setRaporDateRange;
window.applyRaporFilters = applyRaporFilters;
window.raporPrevPage = raporPrevPage;
window.raporNextPage = raporNextPage;
window.changeRaporPageSize = changeRaporPageSize;
window.refreshRaporData = refreshRaporData;
window.exportRaporPDF = exportRaporPDF;
window.exportRaporExcel = exportRaporExcel;

// ============================================
// HESAP HAREKETLERİ 2 - FİNANSAL İŞLEMLER
// ============================================

// HH2 Veri ve Durum Değişkenleri
let hh2AllData = [];
let hh2FilteredData = [];
let hh2CurrentPage = 1;
let hh2PageSize = 10;

// Demo verisi oluştur
function generateHH2DemoData() {
    const users = ['Admin', 'User1', 'Ahmet', 'Mehmet', 'Ayşe', 'Fatma', 'Ali', 'Veli'];
    const operators = ['Admin', 'Sistem', 'Bayi1'];
    const statuses = ['completed', 'completed', 'completed', 'pending', 'cancelled'];
    const data = [];
    
    let runningBalance = 10000; // Başlangıç bakiyesi
    
    // Son 30 gün için rastgele işlemler oluştur
    for (let i = 0; i < 50; i++) {
        const daysAgo = Math.floor(Math.random() * 30);
        const date = new Date();
        date.setDate(date.getDate() - daysAgo);
        date.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));
        
        const isDeposit = Math.random() > 0.4;
        const amount = Math.floor(Math.random() * 5000) + 100;
        const beforeBalance = runningBalance;
        
        if (isDeposit) {
            runningBalance += amount;
        } else {
            runningBalance = Math.max(0, runningBalance - amount);
        }
        
        data.push({
            id: i + 1,
            date: date,
            user: users[Math.floor(Math.random() * users.length)],
            type: isDeposit ? 'deposit' : 'withdraw',
            amount: amount,
            beforeBalance: beforeBalance,
            afterBalance: runningBalance,
            totalBalance: runningBalance,
            status: statuses[Math.floor(Math.random() * statuses.length)],
            operator: operators[Math.floor(Math.random() * operators.length)]
        });
    }
    
    // Tarihe göre sırala (yeniden eskiye)
    data.sort((a, b) => b.date - a.date);
    
    return data;
}

// HH2 Başlatma
function initHH2() {
    hh2AllData = generateHH2DemoData();
    hh2FilteredData = [...hh2AllData];
    hh2CurrentPage = 1;
    
    // Varsayılan tarih aralığını ayarla
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    const startDateInput = document.getElementById('hh2StartDate');
    const endDateInput = document.getElementById('hh2EndDate');
    
    if (startDateInput) startDateInput.value = thirtyDaysAgo.toISOString().split('T')[0];
    if (endDateInput) endDateInput.value = today.toISOString().split('T')[0];
    
    updateHH2Summary();
    renderHH2Table();
}

// Özet kartlarını güncelle
function updateHH2Summary() {
    let totalDeposit = 0;
    let totalWithdraw = 0;
    
    hh2FilteredData.forEach(item => {
        if (item.status === 'completed') {
            if (item.type === 'deposit') {
                totalDeposit += item.amount;
            } else {
                totalWithdraw += item.amount;
            }
        }
    });
    
    const netBalance = totalDeposit - totalWithdraw;
    
    document.getElementById('hh2TotalDeposit').textContent = formatCurrency(totalDeposit);
    document.getElementById('hh2TotalWithdraw').textContent = formatCurrency(totalWithdraw);
    
    const netEl = document.getElementById('hh2NetBalance');
    netEl.textContent = formatCurrency(netBalance);
    netEl.className = 'hh2-card-value ' + (netBalance >= 0 ? 'positive' : 'negative');
    
    document.getElementById('hh2TotalCount').textContent = hh2FilteredData.length;
}

// Para formatla
function formatCurrency(amount) {
    return '₺' + amount.toLocaleString('tr-TR');
}

// Tarih formatla
function formatHH2Date(date) {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year} ${hours}:${minutes}`;
}

// Tabloyu render et
function renderHH2Table() {
    const tbody = document.getElementById('hh2TableBody');
    if (!tbody) return;
    
    const startIdx = (hh2CurrentPage - 1) * hh2PageSize;
    const endIdx = startIdx + hh2PageSize;
    const pageData = hh2FilteredData.slice(startIdx, endIdx);
    
    if (pageData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9">
                    <div class="hh2-empty">
                        <div class="hh2-empty-icon">📭</div>
                        <div class="hh2-empty-text">Kayıt bulunamadı</div>
                        <div class="hh2-empty-subtext">Filtre kriterlerinizi değiştirmeyi deneyin</div>
                    </div>
                </td>
            </tr>
        `;
        updateHH2Pagination();
        return;
    }
    
    let html = '';
    pageData.forEach(item => {
        const rowClass = item.type === 'deposit' ? 'deposit-row' : 'withdraw-row';
        const typeLabel = item.type === 'deposit' ? 'Yatırma' : 'Çekme';
        const typeIcon = item.type === 'deposit' ? '⬆️' : '⬇️';
        const amountClass = item.type === 'deposit' ? 'positive' : 'negative';
        const amountPrefix = item.type === 'deposit' ? '+' : '-';
        
        let statusLabel = '';
        let statusClass = '';
        switch(item.status) {
            case 'completed':
                statusLabel = '✓ Tamamlandı';
                statusClass = 'completed';
                break;
            case 'pending':
                statusLabel = '⏳ Beklemede';
                statusClass = 'pending';
                break;
            case 'cancelled':
                statusLabel = '✗ İptal';
                statusClass = 'cancelled';
                break;
        }
        
        html += `
            <tr class="${rowClass}">
                <td>${formatHH2Date(item.date)}</td>
                <td><strong>${item.user}</strong></td>
                <td class="center">
                    <span class="hh2-type-badge ${item.type}">
                        ${typeIcon} ${typeLabel}
                    </span>
                </td>
                <td class="right">
                    <span class="hh2-amount ${amountClass}">${amountPrefix}${formatCurrency(item.amount)}</span>
                </td>
                <td class="right">
                    <span class="hh2-balance-before">${formatCurrency(item.beforeBalance)}</span>
                </td>
                <td class="right">
                    <span class="hh2-balance-after">${formatCurrency(item.afterBalance)}</span>
                </td>
                <td class="right">
                    <strong>${formatCurrency(item.totalBalance)}</strong>
                </td>
                <td class="center">
                    <span class="hh2-status-badge ${statusClass}">${statusLabel}</span>
                </td>
                <td>${item.operator}</td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
    updateHH2Pagination();
}

// Pagination güncelle
function updateHH2Pagination() {
    const totalItems = hh2FilteredData.length;
    const totalPages = Math.ceil(totalItems / hh2PageSize) || 1;
    const startIdx = (hh2CurrentPage - 1) * hh2PageSize + 1;
    const endIdx = Math.min(hh2CurrentPage * hh2PageSize, totalItems);
    
    document.getElementById('hh2PageInfo').textContent = 
        `${totalItems} kayıttan ${startIdx}-${endIdx} arası gösteriliyor`;
    
    // Sayfa numaralarını oluştur
    let pageNumbersHtml = '';
    for (let i = 1; i <= Math.min(totalPages, 5); i++) {
        const activeClass = i === hh2CurrentPage ? 'active' : '';
        pageNumbersHtml += `<button class="hh2-page-btn ${activeClass}" onclick="goToHH2Page(${i})">${i}</button>`;
    }
    document.getElementById('hh2PageNumbers').innerHTML = pageNumbersHtml;
    
    // Önceki/Sonraki butonları
    document.getElementById('hh2PrevPage').disabled = hh2CurrentPage === 1;
    document.getElementById('hh2NextPage').disabled = hh2CurrentPage === totalPages;
}

// Sayfa değiştir
function goToHH2Page(page) {
    hh2CurrentPage = page;
    renderHH2Table();
}

function hh2PrevPage() {
    if (hh2CurrentPage > 1) {
        hh2CurrentPage--;
        renderHH2Table();
    }
}

function hh2NextPage() {
    const totalPages = Math.ceil(hh2FilteredData.length / hh2PageSize) || 1;
    if (hh2CurrentPage < totalPages) {
        hh2CurrentPage++;
        renderHH2Table();
    }
}

function changeHH2PageSize() {
    const select = document.getElementById('hh2PageSize');
    if (select) {
        hh2PageSize = parseInt(select.value);
        hh2CurrentPage = 1;
        renderHH2Table();
    }
}

// Filtreleri uygula
function applyHH2Filters() {
    const startDate = document.getElementById('hh2StartDate').value;
    const endDate = document.getElementById('hh2EndDate').value;
    const typeFilter = document.getElementById('hh2TypeFilter').value;
    const userSearch = document.getElementById('hh2UserSearch').value.toLowerCase();
    const statusFilter = document.getElementById('hh2StatusFilter').value;
    
    hh2FilteredData = hh2AllData.filter(item => {
        // Tarih filtresi
        if (startDate) {
            const itemDate = new Date(item.date).toISOString().split('T')[0];
            if (itemDate < startDate) return false;
        }
        if (endDate) {
            const itemDate = new Date(item.date).toISOString().split('T')[0];
            if (itemDate > endDate) return false;
        }
        
        // Tip filtresi
        if (typeFilter && item.type !== typeFilter) return false;
        
        // Kullanıcı arama
        if (userSearch && !item.user.toLowerCase().includes(userSearch)) return false;
        
        // Durum filtresi
        if (statusFilter && item.status !== statusFilter) return false;
        
        return true;
    });
    
    hh2CurrentPage = 1;
    updateHH2Summary();
    renderHH2Table();
    showMessage('Filtreler uygulandı', 'success');
}

// Filtreleri temizle
function clearHH2Filters() {
    document.getElementById('hh2StartDate').value = '';
    document.getElementById('hh2EndDate').value = '';
    document.getElementById('hh2TypeFilter').value = '';
    document.getElementById('hh2UserSearch').value = '';
    document.getElementById('hh2StatusFilter').value = '';
    
    hh2FilteredData = [...hh2AllData];
    hh2CurrentPage = 1;
    updateHH2Summary();
    renderHH2Table();
    showMessage('Filtreler temizlendi', 'info');
}

// Yenile
function refreshHH2Data() {
    showMessage('Veriler yenileniyor...', 'info');
    setTimeout(() => {
        hh2AllData = generateHH2DemoData();
        applyHH2Filters();
        showMessage('Veriler güncellendi!', 'success');
    }, 500);
}

// Export fonksiyonları
function exportHH2Excel() {
    showMessage('Excel export özelliği yakında eklenecek...', 'info');
}

function exportHH2PDF() {
    showMessage('PDF export özelliği yakında eklenecek...', 'info');
}

// Global fonksiyonları window'a ekle
window.initHH2 = initHH2;
window.applyHH2Filters = applyHH2Filters;
window.clearHH2Filters = clearHH2Filters;
window.refreshHH2Data = refreshHH2Data;
window.exportHH2Excel = exportHH2Excel;
window.exportHH2PDF = exportHH2PDF;
window.goToHH2Page = goToHH2Page;
window.hh2PrevPage = hh2PrevPage;
window.hh2NextPage = hh2NextPage;
window.changeHH2PageSize = changeHH2PageSize;

// ============================================
// ŞİFRE DEĞİŞTİR BÖLÜMÜ
// ============================================

// Demo kullanıcı şifresi (gerçek uygulamada backend'den gelir)
let currentUserPassword = 'Admin123';

// Şifre görünürlüğünü değiştir
function togglePasswordVisibility(inputId, button) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        button.textContent = '🙈';
    } else {
        input.type = 'password';
        button.textContent = '👁️';
    }
}

// Şifre gücünü kontrol et
function checkPasswordStrength() {
    const password = document.getElementById('newPassword').value;
    const strengthBar = document.getElementById('passwordStrengthBar');
    const strengthText = document.getElementById('passwordStrengthText');
    
    // Gereksinimleri kontrol et
    const hasLength = password.length >= 6;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    
    // Gereksinim göstergelerini güncelle
    updateRequirement('reqLength', hasLength);
    updateRequirement('reqUppercase', hasUppercase);
    updateRequirement('reqLowercase', hasLowercase);
    updateRequirement('reqNumber', hasNumber);
    
    // Şifre gücünü hesapla
    let strength = 0;
    if (hasLength) strength++;
    if (hasUppercase) strength++;
    if (hasLowercase) strength++;
    if (hasNumber) strength++;
    if (password.length >= 10) strength++;
    
    // Güç çubuğunu güncelle
    strengthBar.className = 'pwd-strength-fill';
    strengthText.className = 'pwd-strength-text';
    
    if (password.length === 0) {
        strengthBar.className = 'pwd-strength-fill';
        strengthText.textContent = '';
    } else if (strength <= 1) {
        strengthBar.classList.add('weak');
        strengthText.classList.add('weak');
        strengthText.textContent = 'Zayıf şifre';
    } else if (strength === 2) {
        strengthBar.classList.add('fair');
        strengthText.classList.add('fair');
        strengthText.textContent = 'Orta güçlükte';
    } else if (strength === 3) {
        strengthBar.classList.add('good');
        strengthText.classList.add('good');
        strengthText.textContent = 'İyi şifre';
    } else {
        strengthBar.classList.add('strong');
        strengthText.classList.add('strong');
        strengthText.textContent = 'Güçlü şifre';
    }
    
    // Şifre eşleşmesini de kontrol et
    checkPasswordMatch();
}

// Gereksinim göstergesini güncelle
function updateRequirement(reqId, isValid) {
    const reqElement = document.getElementById(reqId);
    if (reqElement) {
        if (isValid) {
            reqElement.classList.add('valid');
        } else {
            reqElement.classList.remove('valid');
        }
    }
}

// Şifre eşleşmesini kontrol et
function checkPasswordMatch() {
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const confirmInput = document.getElementById('confirmPassword');
    const hint = document.getElementById('confirmPasswordHint');
    
    if (confirmPassword.length === 0) {
        confirmInput.classList.remove('error', 'success');
        hint.textContent = '';
        hint.className = 'pwd-hint';
        return;
    }
    
    if (newPassword === confirmPassword) {
        confirmInput.classList.remove('error');
        confirmInput.classList.add('success');
        hint.textContent = '✓ Şifreler eşleşiyor';
        hint.className = 'pwd-hint success';
    } else {
        confirmInput.classList.remove('success');
        confirmInput.classList.add('error');
        hint.textContent = '✗ Şifreler eşleşmiyor';
        hint.className = 'pwd-hint error';
    }
}

// Şifre değiştirme formunu işle
function handlePasswordChange(event) {
    event.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const currentInput = document.getElementById('currentPassword');
    const currentHint = document.getElementById('currentPasswordHint');
    
    // Mevcut şifre kontrolü
    if (currentPassword !== currentUserPassword) {
        currentInput.classList.add('error');
        currentHint.textContent = '✗ Mevcut şifre yanlış';
        currentHint.className = 'pwd-hint error';
        showMessage('Mevcut şifre yanlış!', 'error');
        return false;
    }
    
    currentInput.classList.remove('error');
    currentHint.textContent = '';
    
    // Yeni şifre gereksinimleri kontrolü
    const hasLength = newPassword.length >= 6;
    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasLowercase = /[a-z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    
    if (!hasLength || !hasUppercase || !hasLowercase || !hasNumber) {
        showMessage('Yeni şifre tüm gereksinimleri karşılamalıdır!', 'error');
        return false;
    }
    
    // Şifre eşleşme kontrolü
    if (newPassword !== confirmPassword) {
        showMessage('Yeni şifreler eşleşmiyor!', 'error');
        return false;
    }
    
    // Eski şifre ile aynı olmamalı
    if (currentPassword === newPassword) {
        showMessage('Yeni şifre eski şifre ile aynı olamaz!', 'error');
        return false;
    }
    
    // Şifre değiştirme işlemi (gerçek uygulamada backend'e istek atılır)
    currentUserPassword = newPassword;
    
    // Başarı modalını göster
    showPasswordSuccessModal();
    
    return false;
}

// Başarı modalını göster
function showPasswordSuccessModal() {
    const overlay = document.createElement('div');
    overlay.className = 'pwd-success-overlay';
    overlay.id = 'pwdSuccessOverlay';
    overlay.innerHTML = `
        <div class="pwd-success-modal">
            <div class="pwd-success-icon">✓</div>
            <h3 class="pwd-success-title">Şifre Değiştirildi!</h3>
            <p class="pwd-success-text">Şifreniz başarıyla güncellendi. Bir sonraki girişinizde yeni şifrenizi kullanabilirsiniz.</p>
            <button class="pwd-success-btn" onclick="closePasswordSuccessModal()">Tamam</button>
        </div>
    `;
    document.body.appendChild(overlay);
    
    // Formu temizle
    resetPasswordForm();
}

// Başarı modalını kapat
function closePasswordSuccessModal() {
    const overlay = document.getElementById('pwdSuccessOverlay');
    if (overlay) {
        overlay.remove();
    }
}

// Formu sıfırla
function resetPasswordForm() {
    const form = document.getElementById('passwordChangeForm');
    if (form) {
        form.reset();
    }
    
    // Tüm input stillerini temizle
    ['currentPassword', 'newPassword', 'confirmPassword'].forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.classList.remove('error', 'success');
            input.type = 'password';
        }
    });
    
    // Hint'leri temizle
    ['currentPasswordHint', 'confirmPasswordHint'].forEach(id => {
        const hint = document.getElementById(id);
        if (hint) {
            hint.textContent = '';
            hint.className = 'pwd-hint';
        }
    });
    
    // Toggle butonlarını sıfırla
    document.querySelectorAll('.pwd-toggle').forEach(btn => {
        btn.textContent = '👁️';
    });
    
    // Şifre gücü göstergesini temizle
    const strengthBar = document.getElementById('passwordStrengthBar');
    const strengthText = document.getElementById('passwordStrengthText');
    if (strengthBar) strengthBar.className = 'pwd-strength-fill';
    if (strengthText) {
        strengthText.className = 'pwd-strength-text';
        strengthText.textContent = '';
    }
    
    // Gereksinimleri sıfırla
    ['reqLength', 'reqUppercase', 'reqLowercase', 'reqNumber'].forEach(id => {
        const req = document.getElementById(id);
        if (req) req.classList.remove('valid');
    });
}

// Şifre Değiştir bölümünü başlat
function initSifreDegistir() {
    resetPasswordForm();
}

// Global fonksiyonları window'a ekle
window.togglePasswordVisibility = togglePasswordVisibility;
window.checkPasswordStrength = checkPasswordStrength;
window.checkPasswordMatch = checkPasswordMatch;
window.handlePasswordChange = handlePasswordChange;
window.closePasswordSuccessModal = closePasswordSuccessModal;
window.resetPasswordForm = resetPasswordForm;
window.initSifreDegistir = initSifreDegistir;

// ============================================
// GELEN KUTUSU - MESAJLAŞMA SİSTEMİ
// ============================================

// Demo mesaj verileri
let inboxMessages = [];
let currentMessageId = null;
let currentInboxTab = 'messages';

// Demo mesajları oluştur
function generateDemoMessages() {
    return [
        {
            id: 1,
            sender: 'Admin',
            senderType: 'admin',
            subject: 'Hoş Geldiniz!',
            body: `Merhaba,

Sistemimize hoş geldiniz! Hesabınız başarıyla oluşturulmuştur.

Herhangi bir sorunuz olursa bu mesajı yanıtlayarak bize ulaşabilirsiniz.

İyi bahisler dileriz!

Saygılarımızla,
Admin Ekibi`,
            date: new Date(2026, 1, 14, 10, 30),
            read: false,
            starred: false
        },
        {
            id: 2,
            sender: 'Admin',
            senderType: 'admin',
            subject: 'Bakiye Yükleme Onaylandı',
            body: `Sayın Kullanıcı,

Hesabınıza 500₺ tutarında bakiye yüklemesi yapılmıştır.

İşlem Detayları:
- Tutar: 500₺
- Tarih: 13.02.2026 15:45
- İşlem No: TRX-2026021345

Keyifli vakit geçirmenizi dileriz!

Admin Ekibi`,
            date: new Date(2026, 1, 13, 15, 45),
            read: false,
            starred: true
        },
        {
            id: 3,
            sender: 'Admin',
            senderType: 'admin',
            subject: 'Güvenlik Bildirimi',
            body: `Merhaba,

Hesabınıza yeni bir cihazdan giriş yapıldı.

Giriş Bilgileri:
- Tarih: 12.02.2026 09:15
- Cihaz: Windows PC
- Konum: İstanbul, Türkiye

Bu giriş size ait değilse, lütfen şifrenizi hemen değiştirin ve bizimle iletişime geçin.

Güvenliğiniz bizim için önemli!

Admin Ekibi`,
            date: new Date(2026, 1, 12, 9, 15),
            read: true,
            starred: false
        },
        {
            id: 4,
            sender: 'Admin',
            senderType: 'admin',
            subject: 'Şubat Ayı Promosyonları',
            body: `Değerli Üyemiz,

Şubat ayına özel kaçırılmayacak fırsatlar sizi bekliyor!

🎁 %100 Hoşgeldin Bonusu
🎯 Kayıpsız Bahis Hakkı
💰 Yatırım Bonusları

Detaylı bilgi için promosyonlar sayfamızı ziyaret edin.

Bol şanslar!
Admin Ekibi`,
            date: new Date(2026, 1, 10, 14, 0),
            read: true,
            starred: false
        }
    ];
}

// Gelen Kutusu'nu başlat
function initGelenKutusu() {
    if (inboxMessages.length === 0) {
        inboxMessages = generateDemoMessages();
    }
    currentInboxTab = 'messages';
    currentMessageId = null;
    
    // Tab'ları sıfırla
    document.querySelectorAll('.inbox-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.tab === 'messages') {
            tab.classList.add('active');
        }
    });
    
    // Görünümleri ayarla
    document.getElementById('inboxMessageList').style.display = 'block';
    document.getElementById('inboxDetail').classList.remove('show');
    document.getElementById('inboxCompose').classList.remove('show');
    
    updateUnreadCount();
    renderMessageList();
}

// Okunmamış sayısını güncelle
function updateUnreadCount() {
    const unreadCount = inboxMessages.filter(m => !m.read).length;
    const countEl = document.getElementById('inboxUnreadCount');
    const badgeEl = document.getElementById('inboxUnreadBadge');
    
    if (countEl) countEl.textContent = unreadCount;
    if (badgeEl) {
        if (unreadCount > 0) {
            badgeEl.classList.add('unread');
        } else {
            badgeEl.classList.remove('unread');
        }
    }
}

// Mesaj listesini render et
function renderMessageList() {
    const listEl = document.getElementById('inboxMessageList');
    if (!listEl) return;
    
    if (inboxMessages.length === 0) {
        listEl.innerHTML = `
            <div class="inbox-empty">
                <div class="inbox-empty-icon">📭</div>
                <div class="inbox-empty-text">Mesaj Kutusu Boş</div>
                <div class="inbox-empty-subtext">Henüz hiç mesajınız yok</div>
            </div>
        `;
        return;
    }
    
    // Tarihe göre sırala (yeniden eskiye)
    const sortedMessages = [...inboxMessages].sort((a, b) => b.date - a.date);
    
    let html = '';
    sortedMessages.forEach(msg => {
        const unreadClass = !msg.read ? 'unread' : '';
        const selectedClass = msg.id === currentMessageId ? 'selected' : '';
        const avatarClass = msg.senderType === 'admin' ? '' : 'user';
        const avatarLetter = msg.sender.charAt(0).toUpperCase();
        
        html += `
            <div class="inbox-message-item ${unreadClass} ${selectedClass}" 
                 onclick="openMessage(${msg.id})" data-id="${msg.id}">
                ${!msg.read ? '<div class="inbox-unread-dot"></div>' : '<div style="width: 10px;"></div>'}
                <div class="inbox-message-avatar ${avatarClass}">${avatarLetter}</div>
                <div class="inbox-message-content">
                    <div class="inbox-message-header">
                        <span class="inbox-message-sender">${msg.sender}</span>
                        <span class="inbox-message-date">${formatInboxDate(msg.date)}</span>
                    </div>
                    <div class="inbox-message-subject">${msg.subject}</div>
                    <div class="inbox-message-preview">${msg.body.substring(0, 60)}...</div>
                </div>
                <div class="inbox-message-actions">
                    <button class="inbox-action-btn ${msg.starred ? 'starred' : ''}" 
                            onclick="event.stopPropagation(); toggleStar(${msg.id})" 
                            title="Yıldızla">
                        ${msg.starred ? '⭐' : '☆'}
                    </button>
                    <button class="inbox-action-btn delete" 
                            onclick="event.stopPropagation(); deleteMessage(${msg.id})" 
                            title="Sil">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    });
    
    listEl.innerHTML = html;
}

// Tarih formatlama
function formatInboxDate(date) {
    const now = new Date();
    const d = new Date(date);
    
    const isToday = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();
    
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const time = `${hours}:${minutes}`;
    
    if (isToday) {
        return `Bugün ${time}`;
    } else if (isYesterday) {
        return `Dün ${time}`;
    } else {
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        return `${day}.${month}.${d.getFullYear()}`;
    }
}

// Tam tarih formatlama
function formatFullDate(date) {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year} ${hours}:${minutes}`;
}

// Tab değiştir
function switchInboxTab(tab) {
    currentInboxTab = tab;
    
    // Tab stillerini güncelle
    document.querySelectorAll('.inbox-tab').forEach(t => {
        t.classList.remove('active');
        if (t.dataset.tab === tab) {
            t.classList.add('active');
        }
    });
    
    // İçerikleri göster/gizle
    const messageList = document.getElementById('inboxMessageList');
    const detail = document.getElementById('inboxDetail');
    const compose = document.getElementById('inboxCompose');
    
    if (tab === 'messages') {
        messageList.style.display = 'block';
        detail.classList.remove('show');
        compose.classList.remove('show');
        renderMessageList();
    } else if (tab === 'compose') {
        messageList.style.display = 'none';
        detail.classList.remove('show');
        compose.classList.add('show');
        // Formu temizle
        document.getElementById('composeSubject').value = '';
        document.getElementById('composeBody').value = '';
    }
}

// Mesajı aç
function openMessage(id) {
    const message = inboxMessages.find(m => m.id === id);
    if (!message) return;
    
    currentMessageId = id;
    
    // Mesajı okundu olarak işaretle
    message.read = true;
    updateUnreadCount();
    renderMessageList();
    
    // Detayları doldur
    document.getElementById('detailSubject').textContent = message.subject;
    document.getElementById('detailSender').textContent = `Gönderen: ${message.sender}`;
    document.getElementById('detailDate').textContent = `Tarih: ${formatFullDate(message.date)}`;
    document.getElementById('detailBody').textContent = message.body;
    
    // Detay panelini göster
    document.getElementById('inboxDetail').classList.add('show');
}

// Mesaj detayını kapat
function closeMessageDetail() {
    currentMessageId = null;
    document.getElementById('inboxDetail').classList.remove('show');
    renderMessageList();
}

// Yıldızla/yıldızı kaldır
function toggleStar(id) {
    const message = inboxMessages.find(m => m.id === id);
    if (message) {
        message.starred = !message.starred;
        renderMessageList();
    }
}

// Mesaj sil
function deleteMessage(id) {
    if (confirm('Bu mesajı silmek istediğinize emin misiniz?')) {
        inboxMessages = inboxMessages.filter(m => m.id !== id);
        
        if (currentMessageId === id) {
            closeMessageDetail();
        }
        
        updateUnreadCount();
        renderMessageList();
        showInboxToast('Mesaj silindi', 'success');
    }
}

// Mevcut mesajı sil
function deleteCurrentMessage() {
    if (currentMessageId) {
        deleteMessage(currentMessageId);
    }
}

// Mesajı yanıtla
function replyToMessage() {
    const message = inboxMessages.find(m => m.id === currentMessageId);
    if (!message) return;
    
    // Compose tab'ına geç
    switchInboxTab('compose');
    
    // Yanıt konusunu ayarla
    const subjectInput = document.getElementById('composeSubject');
    if (!message.subject.startsWith('RE: ')) {
        subjectInput.value = `RE: ${message.subject}`;
    } else {
        subjectInput.value = message.subject;
    }
    
    // Yanıt gövdesine orijinal mesajı ekle
    const bodyInput = document.getElementById('composeBody');
    bodyInput.value = `\n\n--- Orijinal Mesaj ---\nGönderen: ${message.sender}\nTarih: ${formatFullDate(message.date)}\n\n${message.body}`;
    bodyInput.focus();
    bodyInput.setSelectionRange(0, 0);
}

// Mesaj gönder
function sendMessage(event) {
    event.preventDefault();
    
    const subject = document.getElementById('composeSubject').value.trim();
    const body = document.getElementById('composeBody').value.trim();
    
    if (!subject || !body) {
        showInboxToast('Lütfen tüm alanları doldurun', 'error');
        return false;
    }
    
    // Yeni mesaj oluştur (kullanıcının gönderdiği mesaj - demo için Admin'e)
    const newMessage = {
        id: Date.now(),
        sender: 'Siz',
        senderType: 'user',
        subject: subject,
        body: body,
        date: new Date(),
        read: true,
        starred: false
    };
    
    // Mesajı listeye ekle
    inboxMessages.unshift(newMessage);
    
    // Formu temizle
    document.getElementById('composeSubject').value = '';
    document.getElementById('composeBody').value = '';
    
    // Mesaj listesine dön
    switchInboxTab('messages');
    
    showInboxToast('Mesajınız gönderildi!', 'success');
    
    // Demo: Admin'den otomatik yanıt (3 saniye sonra)
    setTimeout(() => {
        const autoReply = {
            id: Date.now() + 1,
            sender: 'Admin',
            senderType: 'admin',
            subject: `RE: ${subject}`,
            body: `Merhaba,\n\nMesajınız için teşekkür ederiz. En kısa sürede size dönüş yapacağız.\n\nBilginize,\nAdmin Ekibi`,
            date: new Date(),
            read: false,
            starred: false
        };
        inboxMessages.unshift(autoReply);
        updateUnreadCount();
        if (currentInboxTab === 'messages') {
            renderMessageList();
        }
        showInboxToast('Yeni mesaj aldınız!', 'success');
    }, 3000);
    
    return false;
}

// Compose'u iptal et
function cancelCompose() {
    document.getElementById('composeSubject').value = '';
    document.getElementById('composeBody').value = '';
    switchInboxTab('messages');
}

// Gelen kutusunu yenile
function refreshInbox() {
    showInboxToast('Mesajlar yenileniyor...', 'success');
    setTimeout(() => {
        renderMessageList();
        updateUnreadCount();
    }, 500);
}

// Toast mesajı göster
function showInboxToast(message, type = 'success') {
    // Varolan toast'ı kaldır
    const existingToast = document.querySelector('.inbox-toast');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = `inbox-toast ${type === 'error' ? 'error' : ''}`;
    toast.innerHTML = `
        <span>${type === 'success' ? '✓' : '⚠️'}</span>
        <span>${message}</span>
    `;
    document.body.appendChild(toast);
    
    // 3 saniye sonra kaldır
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Global fonksiyonları window'a ekle
window.initGelenKutusu = initGelenKutusu;
window.switchInboxTab = switchInboxTab;
window.openMessage = openMessage;
window.closeMessageDetail = closeMessageDetail;
window.toggleStar = toggleStar;
window.deleteMessage = deleteMessage;
window.deleteCurrentMessage = deleteCurrentMessage;
window.replyToMessage = replyToMessage;
window.sendMessage = sendMessage;
window.cancelCompose = cancelCompose;
window.refreshInbox = refreshInbox;

// ============================================
// RAPOR DETAY GÜNLÜK
// ============================================

let rdgCurrentDate = new Date();
let rdgData = [];

// Türkçe gün ve ay isimleri
const turkishDays = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const turkishMonths = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

// Demo veri oluştur
function generateRDGData(date) {
    const users = ['Admin', 'User1', 'Ahmet', 'Mehmet', 'Ayşe', 'Fatma', 'Ali'];
    const matches = [
        'Galatasaray - Fenerbahçe',
        'Barcelona - Real Madrid', 
        'Manchester City - Liverpool',
        'Bayern Münih - Dortmund',
        'Juventus - Inter',
        'PSG - Marseille'
    ];
    const betTypes = ['Maç Sonucu (MS)', 'Çifte Şans', 'İlk Yarı Sonucu', 'Alt/Üst 2.5', 'Karşılıklı Gol', 'Handikap'];
    const statuses = ['won', 'lost', 'pending', 'won', 'lost', 'pending', 'won'];
    
    const data = [];
    const itemCount = Math.floor(Math.random() * 15) + 10; // 10-25 arası
    
    for (let i = 0; i < itemCount; i++) {
        const hour = Math.floor(Math.random() * 24);
        const minute = Math.floor(Math.random() * 60);
        const amount = (Math.floor(Math.random() * 50) + 1) * 10; // 10-500
        const odds = (Math.random() * 9 + 1.1).toFixed(2);
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        
        let payout = 0;
        if (status === 'won') {
            payout = amount * parseFloat(odds);
        }
        
        data.push({
            id: i + 1,
            time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
            hour: hour,
            couponNo: `KPN${Date.now()}${i}`.slice(-10),
            user: users[Math.floor(Math.random() * users.length)],
            match: matches[Math.floor(Math.random() * matches.length)],
            betType: betTypes[Math.floor(Math.random() * betTypes.length)],
            amount: amount,
            odds: parseFloat(odds),
            payout: payout,
            status: status
        });
    }
    
    // Saate göre sırala
    data.sort((a, b) => {
        const [aH, aM] = a.time.split(':').map(Number);
        const [bH, bM] = b.time.split(':').map(Number);
        return (bH * 60 + bM) - (aH * 60 + aM);
    });
    
    return data;
}

// Rapor Detay Günlük'ü başlat
function initRaporDetayGunluk() {
    rdgCurrentDate = new Date();
    rdgData = generateRDGData(rdgCurrentDate);
    
    // Tarih seçiciyi ayarla
    const datePicker = document.getElementById('rdgDatePicker');
    if (datePicker) {
        datePicker.value = formatDateForInput(rdgCurrentDate);
        datePicker.max = formatDateForInput(new Date()); // Bugünden ileri gidemez
    }
    
    updateRDGDisplay();
}

// Tarih formatla
function formatFullDate(date) {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year} ${hours}:${minutes}`;
}

// Önceki gün
function rdgPrevDay() {
    rdgCurrentDate.setDate(rdgCurrentDate.getDate() - 1);
    rdgData = generateRDGData(rdgCurrentDate);
    
    const datePicker = document.getElementById('rdgDatePicker');
    if (datePicker) datePicker.value = formatDateForInput(rdgCurrentDate);
    
    updateRDGDisplay();
}

// Sonraki gün
function rdgNextDay() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const current = new Date(rdgCurrentDate);
    current.setHours(0, 0, 0, 0);
    
    if (current >= today) return; // Bugünden ileri gidemez
    
    rdgCurrentDate.setDate(rdgCurrentDate.getDate() + 1);
    rdgData = generateRDGData(rdgCurrentDate);
    
    const datePicker = document.getElementById('rdgDatePicker');
    if (datePicker) datePicker.value = formatDateForInput(rdgCurrentDate);
    
    updateRDGDisplay();
}

// Tarih seçici değiştiğinde
function rdgChangeDate() {
    const datePicker = document.getElementById('rdgDatePicker');
    if (datePicker && datePicker.value) {
        rdgCurrentDate = new Date(datePicker.value);
        rdgData = generateRDGData(rdgCurrentDate);
        updateRDGDisplay();
    }
}

// Tüm ekranı güncelle
function updateRDGDisplay() {
    // Tarih başlığını güncelle
    const dateEl = document.getElementById('rdgCurrentDate');
    if (dateEl) dateEl.textContent = formatTurkishDate(rdgCurrentDate);
    
    // İleri butonunu kontrol et
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const current = new Date(rdgCurrentDate);
    current.setHours(0, 0, 0, 0);
    
    const nextBtn = document.getElementById('rdgNextBtn');
    if (nextBtn) nextBtn.disabled = current >= today;
    
    // İstatistikleri hesapla
    const totalDeposited = rdgData.reduce((sum, item) => sum + item.amount, 0);
    const wonItems = rdgData.filter(item => item.status === 'won');
    const lostItems = rdgData.filter(item => item.status === 'lost');
    const pendingItems = rdgData.filter(item => item.status === 'pending');
    const totalPaid = wonItems.reduce((sum, item) => sum + item.payout, 0);
    const netProfit = totalDeposited - totalPaid;
    
    // Özet kartları güncelle
    document.getElementById('rdgTotalDeposited').textContent = formatCurrency(totalDeposited);
    document.getElementById('rdgWonCount').textContent = wonItems.length;
    document.getElementById('rdgLostCount').textContent = lostItems.length;
    document.getElementById('rdgActiveCount').textContent = pendingItems.length;
    
    const netProfitEl = document.getElementById('rdgNetProfit');
    netProfitEl.textContent = (netProfit >= 0 ? '+' : '') + formatCurrency(netProfit);
    netProfitEl.className = 'rdg-card-value ' + (netProfit >= 0 ? 'positive' : 'negative');
    
    // Saatlik grafik
    renderHourlyChart();
    
    // Günün en'leri
    updateHighlights();
    
    // İşlem tablosu
    renderTransactionTable();
    
    // Alt özet bar
    updateProfitBar(totalDeposited, totalPaid, netProfit, wonItems.length, rdgData.length);
}

// Saatlik grafik render
function renderHourlyChart() {
    const chartEl = document.getElementById('rdgHourlyChart');
    if (!chartEl) return;
    
    // Saatlik verileri hesapla
    const hourlyData = new Array(24).fill(0);
    rdgData.forEach(item => {
        hourlyData[item.hour]++;
    });
    
    const maxValue = Math.max(...hourlyData, 1);
    
    let html = '';
    for (let i = 0; i < 24; i++) {
        const height = (hourlyData[i] / maxValue) * 100;
        const value = hourlyData[i];
        html += `<div class="rdg-chart-bar" style="height: ${Math.max(height, 4)}%" data-value="${value} işlem (${String(i).padStart(2, '0')}:00)"></div>`;
    }
    
    chartEl.innerHTML = html;
}

// Günün en'leri güncelle
function updateHighlights() {
    // En yüksek kazanç
    const wonItems = rdgData.filter(item => item.status === 'won');
    if (wonItems.length > 0) {
        const topWin = wonItems.reduce((max, item) => item.payout > max.payout ? item : max, wonItems[0]);
        document.getElementById('rdgTopWinAmount').textContent = formatCurrency(topWin.payout);
        document.getElementById('rdgTopWinUser').textContent = topWin.user;
    } else {
        document.getElementById('rdgTopWinAmount').textContent = '₺0';
        document.getElementById('rdgTopWinUser').textContent = 'Henüz kazanan yok';
    }
    
    // En çok oynanan maç
    const matchCounts = {};
    rdgData.forEach(item => {
        matchCounts[item.match] = (matchCounts[item.match] || 0) + 1;
    });
    const topMatch = Object.entries(matchCounts).sort((a, b) => b[1] - a[1])[0];
    if (topMatch) {
        document.getElementById('rdgTopMatch').textContent = topMatch[0];
        document.getElementById('rdgTopMatchCount').textContent = `${topMatch[1]} kupon`;
    }
    
    // En popüler bahis tipi
    const betTypeCounts = {};
    rdgData.forEach(item => {
        betTypeCounts[item.betType] = (betTypeCounts[item.betType] || 0) + 1;
    });
    const topBetType = Object.entries(betTypeCounts).sort((a, b) => b[1] - a[1])[0];
    if (topBetType) {
        document.getElementById('rdgTopBetType').textContent = topBetType[0];
        document.getElementById('rdgTopBetTypeCount').textContent = `${topBetType[1]} kez`;
    }
    
    // En aktif kullanıcı
    const userCounts = {};
    rdgData.forEach(item => {
        userCounts[item.user] = (userCounts[item.user] || 0) + 1;
    });
    const topUser = Object.entries(userCounts).sort((a, b) => b[1] - a[1])[0];
    if (topUser) {
        document.getElementById('rdgTopUser').textContent = topUser[0];
        document.getElementById('rdgTopUserCount').textContent = `${topUser[1]} kupon`;
    }
}

// İşlem tablosu render
function renderTransactionTable() {
    const tableBody = document.getElementById('rdgTransactionTable');
    if (!tableBody) return;
    
    if (rdgData.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="9">
                    <div class="rdg-empty">
                        <div class="rdg-empty-icon">📭</div>
                        <div class="rdg-empty-text">Bu tarihte işlem yok</div>
                        <div class="rdg-empty-subtext">Başka bir tarih seçebilirsiniz</div>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    rdgData.forEach(item => {
        let statusLabel = '';
        let statusClass = '';
        switch(item.status) {
            case 'won':
                statusLabel = '✓ Kazandı';
                statusClass = 'won';
                break;
            case 'lost':
                statusLabel = '✗ Kaybetti';
                statusClass = 'lost';
                break;
            case 'pending':
                statusLabel = '⏳ Devam';
                statusClass = 'pending';
                break;
        }
        
        html += `
            <tr>
                <td><strong>${item.time}</strong></td>
                <td>${item.couponNo}</td>
                <td>${item.user}</td>
                <td>${item.match}</td>
                <td>${item.betType}</td>
                <td class="right">${formatCurrency(item.amount)}</td>
                <td class="center">${item.odds.toFixed(2)}</td>
                <td class="right">${item.status === 'won' ? formatCurrency(item.payout) : '-'}</td>
                <td class="center"><span class="rdg-status ${statusClass}">${statusLabel}</span></td>
            </tr>
        `;
    });
    
    tableBody.innerHTML = html;
}

// Kâr/Zarar özet bar
function updateProfitBar(deposited, paid, net, wonCount, totalCount) {
    document.getElementById('rdgBarDeposited').textContent = formatCurrency(deposited);
    document.getElementById('rdgBarPaid').textContent = formatCurrency(paid);
    
    const netEl = document.getElementById('rdgBarNet');
    netEl.textContent = (net >= 0 ? '+' : '') + formatCurrency(net);
    netEl.className = 'rdg-profit-value ' + (net >= 0 ? 'positive' : 'negative');
    
    const successRate = totalCount > 0 ? Math.round((wonCount / totalCount) * 100) : 0;
    document.getElementById('rdgBarSuccessRate').textContent = `%${successRate}`;
}

// Yenile
function refreshRDG() {
    showMessage('Veriler yenileniyor...', 'info');
    rdgData = generateRDGData(rdgCurrentDate);
    setTimeout(() => {
        updateRDGDisplay();
        showMessage('Veriler güncellendi!', 'success');
    }, 500);
}

// Global fonksiyonları window'a ekle
window.initRaporDetayGunluk = initRaporDetayGunluk;
window.rdgPrevDay = rdgPrevDay;
window.rdgNextDay = rdgNextDay;
window.rdgChangeDate = rdgChangeDate;
window.refreshRDG = refreshRDG;

// ==========================================
// BAYİ ÇÖP KUTUSU FONKSİYONLARI
// ==========================================

let bckData = [];
let bckFilteredData = [];
let bckCurrentPage = 1;
let bckItemsPerPage = 10;
let bckSelectedDealer = null;
let bckPendingAction = null;
let bckSelectedIds = [];

// Örnek veri oluştur
function generateBCKData() {
    const names = ['Merkez Bayi', 'Yıldız Oyun', 'Şans Noktası', 'Altın Kupon', 'Mega Bahis', 'Super Bayi', 'Lucky Point', 'Winner Club', 'Jackpot Center', 'Fortune Bay'];
    const regions = ['Marmara', 'Ege', 'Akdeniz', 'İç Anadolu', 'Karadeniz', 'Doğu Anadolu', 'Güneydoğu'];
    const reasons = ['manual', 'auto', 'violation'];
    const reasonTexts = {
        manual: 'Admin tarafından manuel olarak silindi.',
        auto: '30 günden fazla inaktif kaldığı için otomatik silindi.',
        violation: 'Platform kurallarını ihlal ettiği için silindi.'
    };
    const admins = ['admin', 'superadmin', 'moderator', 'system'];
    
    const data = [];
    const now = new Date();
    
    for (let i = 0; i < 47; i++) {
        const reason = reasons[Math.floor(Math.random() * reasons.length)];
        const deleteDate = new Date(now);
        deleteDate.setDate(deleteDate.getDate() - Math.floor(Math.random() * 60));
        
        const regDate = new Date(deleteDate);
        regDate.setMonth(regDate.getMonth() - Math.floor(Math.random() * 24) - 1);
        
        data.push({
            id: 'BYI-' + (10000 + i),
            name: names[Math.floor(Math.random() * names.length)] + ' ' + (i + 1),
            phone: '05' + (30 + Math.floor(Math.random() * 20)) + ' ' + 
                   (100 + Math.floor(Math.random() * 900)) + ' ' + 
                   (10 + Math.floor(Math.random() * 90)) + ' ' + 
                   (10 + Math.floor(Math.random() * 90)),
            email: 'bayi' + (i + 1) + '@mail.com',
            region: regions[Math.floor(Math.random() * regions.length)],
            regDate: regDate.toISOString().split('T')[0],
            deleteDate: deleteDate.toISOString().split('T')[0],
            deletedBy: admins[Math.floor(Math.random() * admins.length)],
            reason: reason,
            reasonText: reasonTexts[reason],
            volume: Math.floor(Math.random() * 500000) + 10000,
            txCount: Math.floor(Math.random() * 500) + 50,
            subDealers: Math.floor(Math.random() * 10),
            members: Math.floor(Math.random() * 200) + 10
        });
    }
    
    return data.sort((a, b) => new Date(b.deleteDate) - new Date(a.deleteDate));
}

// Bayi Çöp Kutusu başlat
function initBayiCopKutusu() {
    bckData = generateBCKData();
    bckFilteredData = [...bckData];
    bckCurrentPage = 1;
    bckSelectedIds = [];
    
    // Tarihleri ayarla
    const now = new Date();
    const startDate = new Date(now);
    startDate.setMonth(startDate.getMonth() - 1);
    
    document.getElementById('bckStartDate').value = startDate.toISOString().split('T')[0];
    document.getElementById('bckEndDate').value = now.toISOString().split('T')[0];
    
    updateBCKSummary();
    renderBCKTable();
}

// Özet kartları güncelle
function updateBCKSummary() {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const monthDeleted = bckData.filter(d => new Date(d.deleteDate) >= monthStart).length;
    const autoDeleted = bckData.filter(d => d.reason === 'auto').length;
    
    document.getElementById('bckTotalDeleted').textContent = bckData.length;
    document.getElementById('bckMonthDeleted').textContent = monthDeleted;
    document.getElementById('bckAutoDeleted').textContent = autoDeleted;
    document.getElementById('bckRestored').textContent = Math.floor(Math.random() * 10) + 5;
}

// Tablo render
function renderBCKTable() {
    const tbody = document.getElementById('bckTableBody');
    const emptyState = document.getElementById('bckEmptyState');
    const pagination = document.getElementById('bckPagination');
    
    if (bckFilteredData.length === 0) {
        tbody.innerHTML = '';
        emptyState.style.display = 'block';
        pagination.style.display = 'none';
        document.getElementById('bckTableCount').textContent = '(0 kayıt)';
        return;
    }
    
    emptyState.style.display = 'none';
    pagination.style.display = 'flex';
    
    const start = (bckCurrentPage - 1) * bckItemsPerPage;
    const end = start + bckItemsPerPage;
    const pageData = bckFilteredData.slice(start, end);
    
    document.getElementById('bckTableCount').textContent = `(${bckFilteredData.length} kayıt)`;
    
    tbody.innerHTML = pageData.map(dealer => `
        <tr>
            <td>
                <input type="checkbox" class="bck-checkbox" 
                    ${bckSelectedIds.includes(dealer.id) ? 'checked' : ''} 
                    onchange="bckToggleSelect('${dealer.id}')">
            </td>
            <td>
                <div class="bck-dealer-info">
                    <div class="bck-dealer-name">${dealer.name}</div>
                    <div class="bck-dealer-id">${dealer.id}</div>
                </div>
            </td>
            <td>
                <div class="bck-contact-info">
                    <div class="bck-contact-phone">${dealer.phone}</div>
                    <div class="bck-contact-email">${dealer.email}</div>
                </div>
            </td>
            <td>${formatDate(dealer.deleteDate)}</td>
            <td>${dealer.deletedBy}</td>
            <td class="center">
                <span class="bck-reason-badge ${dealer.reason}">
                    ${dealer.reason === 'manual' ? '✋ Manuel' : 
                      dealer.reason === 'auto' ? '⏰ Otomatik' : '⛔ İhlal'}
                </span>
            </td>
            <td>
                <div class="bck-volume">
                    <div class="bck-volume-amount">₺${dealer.volume.toLocaleString('tr-TR')}</div>
                    <div class="bck-volume-count">${dealer.txCount} işlem</div>
                </div>
            </td>
            <td class="center">
                <div class="bck-actions">
                    <button class="bck-action-btn restore" onclick="bckRestore('${dealer.id}')" title="Geri Yükle">♻️</button>
                    <button class="bck-action-btn detail" onclick="bckShowDetail('${dealer.id}')" title="Detay">🔍</button>
                    <button class="bck-action-btn delete" onclick="bckPermanentDelete('${dealer.id}')" title="Kalıcı Sil">❌</button>
                </div>
            </td>
        </tr>
    `).join('');
    
    renderBCKPagination();
}

// Tarih formatla
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// Pagination render
function renderBCKPagination() {
    const totalPages = Math.ceil(bckFilteredData.length / bckItemsPerPage);
    const start = (bckCurrentPage - 1) * bckItemsPerPage + 1;
    const end = Math.min(bckCurrentPage * bckItemsPerPage, bckFilteredData.length);
    
    document.getElementById('bckPaginationInfo').textContent = 
        `${start}-${end} / ${bckFilteredData.length} kayıt gösteriliyor`;
    
    const buttons = document.getElementById('bckPaginationButtons');
    let html = '';
    
    html += `<button class="bck-page-btn" onclick="bckChangePage(${bckCurrentPage - 1})" ${bckCurrentPage === 1 ? 'disabled' : ''}>‹</button>`;
    
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= bckCurrentPage - 1 && i <= bckCurrentPage + 1)) {
            html += `<button class="bck-page-btn ${i === bckCurrentPage ? 'active' : ''}" onclick="bckChangePage(${i})">${i}</button>`;
        } else if (i === bckCurrentPage - 2 || i === bckCurrentPage + 2) {
            html += `<button class="bck-page-btn" disabled>...</button>`;
        }
    }
    
    html += `<button class="bck-page-btn" onclick="bckChangePage(${bckCurrentPage + 1})" ${bckCurrentPage === totalPages ? 'disabled' : ''}>›</button>`;
    
    buttons.innerHTML = html;
}

// Sayfa değiştir
function bckChangePage(page) {
    const totalPages = Math.ceil(bckFilteredData.length / bckItemsPerPage);
    if (page < 1 || page > totalPages) return;
    bckCurrentPage = page;
    renderBCKTable();
}

// Filtreleri uygula
function bckApplyFilters() {
    const search = document.getElementById('bckSearchInput').value.toLowerCase();
    const startDate = document.getElementById('bckStartDate').value;
    const endDate = document.getElementById('bckEndDate').value;
    const reason = document.getElementById('bckReasonFilter').value;
    const region = document.getElementById('bckRegionFilter').value;
    
    bckFilteredData = bckData.filter(dealer => {
        // Arama
        if (search && !dealer.name.toLowerCase().includes(search) && 
            !dealer.id.toLowerCase().includes(search) && 
            !dealer.phone.includes(search)) {
            return false;
        }
        
        // Tarih aralığı
        if (startDate && new Date(dealer.deleteDate) < new Date(startDate)) return false;
        if (endDate && new Date(dealer.deleteDate) > new Date(endDate)) return false;
        
        // Sebep
        if (reason && dealer.reason !== reason) return false;
        
        // Bölge
        if (region) {
            const regionMap = {
                'marmara': 'Marmara',
                'ege': 'Ege',
                'akdeniz': 'Akdeniz',
                'ic-anadolu': 'İç Anadolu',
                'karadeniz': 'Karadeniz',
                'dogu': 'Doğu Anadolu',
                'guneydogu': 'Güneydoğu'
            };
            if (dealer.region !== regionMap[region]) return false;
        }
        
        return true;
    });
    
    bckCurrentPage = 1;
    renderBCKTable();
    
    showMessage(`${bckFilteredData.length} kayıt bulundu`, 'info');
}

// Seçim toggle
function bckToggleSelect(id) {
    const idx = bckSelectedIds.indexOf(id);
    if (idx > -1) {
        bckSelectedIds.splice(idx, 1);
    } else {
        bckSelectedIds.push(id);
    }
    document.getElementById('bckSelectAll').checked = 
        bckSelectedIds.length === bckFilteredData.length && bckFilteredData.length > 0;
}

// Tümünü seç/kaldır
function bckToggleAll() {
    const checked = document.getElementById('bckSelectAll').checked;
    if (checked) {
        const start = (bckCurrentPage - 1) * bckItemsPerPage;
        const end = start + bckItemsPerPage;
        const pageData = bckFilteredData.slice(start, end);
        bckSelectedIds = pageData.map(d => d.id);
    } else {
        bckSelectedIds = [];
    }
    renderBCKTable();
}

// Geri yükle
function bckRestore(id) {
    bckPendingAction = { type: 'restore', ids: [id] };
    const dealer = bckData.find(d => d.id === id);
    
    document.getElementById('bckConfirmIcon').textContent = '♻️';
    document.getElementById('bckConfirmTitle').textContent = 'Bayiyi Geri Yükle';
    document.getElementById('bckConfirmText').textContent = 
        `"${dealer.name}" (${id}) bayisini geri yüklemek istediğinize emin misiniz?`;
    document.getElementById('bckConfirmWarning').style.display = 'none';
    document.getElementById('bckConfirmBtn').textContent = 'Geri Yükle';
    document.getElementById('bckConfirmBtn').className = 'bck-modal-btn restore';
    
    document.getElementById('bckConfirmModal').classList.add('active');
}

// Kalıcı sil
function bckPermanentDelete(id) {
    bckPendingAction = { type: 'delete', ids: [id] };
    const dealer = bckData.find(d => d.id === id);
    
    document.getElementById('bckConfirmIcon').textContent = '⚠️';
    document.getElementById('bckConfirmTitle').textContent = 'Kalıcı Silme';
    document.getElementById('bckConfirmText').textContent = 
        `"${dealer.name}" (${id}) bayisini kalıcı olarak silmek istediğinize emin misiniz?`;
    document.getElementById('bckConfirmWarning').style.display = 'block';
    document.getElementById('bckConfirmBtn').textContent = 'Kalıcı Sil';
    document.getElementById('bckConfirmBtn').className = 'bck-modal-btn delete';
    
    document.getElementById('bckConfirmModal').classList.add('active');
}

// Toplu geri yükle
function bckBulkRestore() {
    if (bckSelectedIds.length === 0) {
        showMessage('Lütfen önce bayi seçin', 'warning');
        return;
    }
    
    bckPendingAction = { type: 'restore', ids: [...bckSelectedIds] };
    
    document.getElementById('bckConfirmIcon').textContent = '♻️';
    document.getElementById('bckConfirmTitle').textContent = 'Toplu Geri Yükleme';
    document.getElementById('bckConfirmText').textContent = 
        `Seçili ${bckSelectedIds.length} bayiyi geri yüklemek istediğinize emin misiniz?`;
    document.getElementById('bckConfirmWarning').style.display = 'none';
    document.getElementById('bckConfirmBtn').textContent = 'Geri Yükle';
    document.getElementById('bckConfirmBtn').className = 'bck-modal-btn restore';
    
    document.getElementById('bckConfirmModal').classList.add('active');
}

// Toplu kalıcı sil
function bckBulkDelete() {
    if (bckSelectedIds.length === 0) {
        showMessage('Lütfen önce bayi seçin', 'warning');
        return;
    }
    
    bckPendingAction = { type: 'delete', ids: [...bckSelectedIds] };
    
    document.getElementById('bckConfirmIcon').textContent = '⚠️';
    document.getElementById('bckConfirmTitle').textContent = 'Toplu Kalıcı Silme';
    document.getElementById('bckConfirmText').textContent = 
        `Seçili ${bckSelectedIds.length} bayiyi kalıcı olarak silmek istediğinize emin misiniz?`;
    document.getElementById('bckConfirmWarning').style.display = 'block';
    document.getElementById('bckConfirmBtn').textContent = 'Kalıcı Sil';
    document.getElementById('bckConfirmBtn').className = 'bck-modal-btn delete';
    
    document.getElementById('bckConfirmModal').classList.add('active');
}

// Onay modalı kapat
function bckCloseConfirmModal() {
    document.getElementById('bckConfirmModal').classList.remove('active');
    bckPendingAction = null;
}

// İşlemi onayla
function bckConfirmAction() {
    if (!bckPendingAction) return;
    
    if (bckPendingAction.type === 'restore') {
        // Geri yükle
        bckPendingAction.ids.forEach(id => {
            const idx = bckData.findIndex(d => d.id === id);
            if (idx > -1) bckData.splice(idx, 1);
        });
        showMessage(`${bckPendingAction.ids.length} bayi başarıyla geri yüklendi`, 'success');
    } else if (bckPendingAction.type === 'delete') {
        // Kalıcı sil
        bckPendingAction.ids.forEach(id => {
            const idx = bckData.findIndex(d => d.id === id);
            if (idx > -1) bckData.splice(idx, 1);
        });
        showMessage(`${bckPendingAction.ids.length} bayi kalıcı olarak silindi`, 'success');
    }
    
    bckSelectedIds = [];
    bckFilteredData = [...bckData];
    bckApplyFilters();
    bckCloseConfirmModal();
    bckCloseDetailModal();
    updateBCKSummary();
}

// Detay göster
function bckShowDetail(id) {
    const dealer = bckData.find(d => d.id === id);
    if (!dealer) return;
    
    bckSelectedDealer = dealer;
    
    document.getElementById('bckDetailId').textContent = dealer.id;
    document.getElementById('bckDetailName').textContent = dealer.name;
    document.getElementById('bckDetailPhone').textContent = dealer.phone;
    document.getElementById('bckDetailEmail').textContent = dealer.email;
    document.getElementById('bckDetailRegion').textContent = dealer.region;
    document.getElementById('bckDetailRegDate').textContent = formatDate(dealer.regDate);
    
    document.getElementById('bckDetailVolume').textContent = '₺' + dealer.volume.toLocaleString('tr-TR');
    document.getElementById('bckDetailTxCount').textContent = dealer.txCount.toLocaleString('tr-TR');
    document.getElementById('bckDetailSubDealers').textContent = dealer.subDealers;
    document.getElementById('bckDetailMembers').textContent = dealer.members;
    
    document.getElementById('bckDetailDeleteDate').textContent = formatDate(dealer.deleteDate);
    document.getElementById('bckDetailDeletedBy').textContent = dealer.deletedBy;
    document.getElementById('bckDetailReason').textContent = dealer.reasonText;
    
    document.getElementById('bckDetailModal').classList.add('active');
}

// Detay modal kapat
function bckCloseDetailModal() {
    document.getElementById('bckDetailModal').classList.remove('active');
    bckSelectedDealer = null;
}

// Modaldan geri yükle
function bckRestoreFromModal() {
    if (!bckSelectedDealer) return;
    bckRestore(bckSelectedDealer.id);
}

// Global fonksiyonları window'a ekle
window.initBayiCopKutusu = initBayiCopKutusu;
window.bckApplyFilters = bckApplyFilters;
window.bckToggleSelect = bckToggleSelect;
window.bckToggleAll = bckToggleAll;
window.bckChangePage = bckChangePage;
window.bckRestore = bckRestore;
window.bckPermanentDelete = bckPermanentDelete;
window.bckBulkRestore = bckBulkRestore;
window.bckBulkDelete = bckBulkDelete;
window.bckShowDetail = bckShowDetail;
window.bckCloseDetailModal = bckCloseDetailModal;
window.bckCloseConfirmModal = bckCloseConfirmModal;
window.bckConfirmAction = bckConfirmAction;
window.bckRestoreFromModal = bckRestoreFromModal;

// ==========================================
// HESABIM FONKSİYONLARI
// ==========================================

let accUserData = null;

// Hesabım başlat
function initHesabim() {
    // Kullanıcı verisi oluştur
    accUserData = generateAccUserData();
    
    // Verileri göster
    updateAccDisplay();
    
    // Son aktiviteleri göster
    renderAccActivities();
}

// Kullanıcı verisi oluştur
function generateAccUserData() {
    const regDate = new Date();
    regDate.setMonth(regDate.getMonth() - Math.floor(Math.random() * 24) - 6);
    
    const now = new Date();
    const memberDays = Math.floor((now - regDate) / (1000 * 60 * 60 * 24));
    
    const lastLogin = new Date();
    lastLogin.setHours(lastLogin.getHours() - Math.floor(Math.random() * 5));
    
    return {
        id: 'USR-10001',
        name: 'Admin User',
        username: 'admin_user',
        role: 'Süper Admin',
        email: 'admin@trust40.com',
        phone: '+90 532 XXX XX XX',
        regDate: regDate.toISOString().split('T')[0],
        lastLogin: lastLogin,
        memberDays: memberDays,
        balance: Math.floor(Math.random() * 50000) + 10000,
        totalDeposit: Math.floor(Math.random() * 200000) + 50000,
        totalWin: Math.floor(Math.random() * 150000) + 30000,
        totalBets: Math.floor(Math.random() * 500) + 100,
        activeCoupons: Math.floor(Math.random() * 10) + 1,
        winRate: Math.floor(Math.random() * 30) + 50,
        totalProfit: 0,
        accountType: 'Premium'
    };
}

// Verileri güncelle
function updateAccDisplay() {
    if (!accUserData) return;
    
    // Son giriş
    const lastLoginStr = accUserData.lastLogin.toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    document.getElementById('accLastLogin').textContent = lastLoginStr;
    
    // Profil kartı
    document.getElementById('accUserName').textContent = accUserData.name;
    document.getElementById('accUserRole').textContent = accUserData.role;
    document.getElementById('accUserId').textContent = accUserData.id;
    
    // Profil istatistikleri
    document.getElementById('accTotalBets').textContent = accUserData.totalBets.toLocaleString('tr-TR');
    document.getElementById('accWinRate').textContent = `%${accUserData.winRate}`;
    document.getElementById('accMemberDays').textContent = accUserData.memberDays.toLocaleString('tr-TR');
    
    // Net kar hesaplama
    accUserData.totalProfit = accUserData.totalWin - accUserData.totalDeposit;
    const profitEl = document.getElementById('accTotalProfit');
    profitEl.textContent = (accUserData.totalProfit >= 0 ? '+' : '') + '₺' + Math.abs(accUserData.totalProfit).toLocaleString('tr-TR');
    profitEl.className = 'acc-profile-stat-value ' + (accUserData.totalProfit >= 0 ? 'positive' : 'negative');
    
    // Özet kartları
    document.getElementById('accBalance').textContent = '₺' + accUserData.balance.toLocaleString('tr-TR');
    document.getElementById('accTotalDeposit').textContent = '₺' + accUserData.totalDeposit.toLocaleString('tr-TR');
    document.getElementById('accTotalWin').textContent = '₺' + accUserData.totalWin.toLocaleString('tr-TR');
    document.getElementById('accActiveCoupons').textContent = accUserData.activeCoupons;
    
    // Hesap bilgileri
    document.getElementById('accInfoUsername').textContent = accUserData.username;
    document.getElementById('accInfoEmail').textContent = accUserData.email;
    document.getElementById('accInfoPhone').textContent = accUserData.phone;
    document.getElementById('accInfoRegDate').textContent = formatDate(accUserData.regDate);
    document.getElementById('accInfoType').textContent = accUserData.accountType;
}

// Son aktiviteleri render et
function renderAccActivities() {
    const activities = [
        { type: 'bet', text: 'Galatasaray - Fenerbahçe maçına bahis', time: '15 dk önce', amount: -250 },
        { type: 'win', text: 'Barcelona - Real Madrid kupon kazandı', time: '2 saat önce', amount: 1250 },
        { type: 'deposit', text: 'Hesaba para yatırıldı', time: '5 saat önce', amount: 1000 },
        { type: 'loss', text: 'Manchester City - Liverpool kupon kaybetti', time: 'Dün', amount: -500 },
        { type: 'withdraw', text: 'Para çekme talebi onaylandı', time: '2 gün önce', amount: -2000 }
    ];
    
    const list = document.getElementById('accActivityList');
    list.innerHTML = activities.map(act => `
        <div class="acc-activity-item">
            <div class="acc-activity-icon ${act.type}">${getActivityIcon(act.type)}</div>
            <div class="acc-activity-info">
                <div class="acc-activity-text">${act.text}</div>
                <div class="acc-activity-time">${act.time}</div>
            </div>
            <div class="acc-activity-amount ${act.amount >= 0 ? 'positive' : 'negative'}">
                ${act.amount >= 0 ? '+' : ''}₺${Math.abs(act.amount).toLocaleString('tr-TR')}
            </div>
        </div>
    `).join('');
}

// Aktivite ikonu al
function getActivityIcon(type) {
    const icons = {
        bet: '🎲',
        win: '🏆',
        loss: '❌',
        deposit: '💰',
        withdraw: '🏧'
    };
    return icons[type] || '📋';
}

// Hızlı eylem
function accQuickAction(action) {
    switch(action) {
        case 'deposit':
            showMessage('Para yatırma sayfasına yönlendiriliyorsunuz...', 'info');
            break;
        case 'withdraw':
            showMessage('Para çekme sayfasına yönlendiriliyorsunuz...', 'info');
            break;
        case 'history':
            // Hesap Hareketleri 1'e yönlendir
            const historyItem = document.querySelector('[data-target="hesap-hareketleri1"]');
            if (historyItem) historyItem.click();
            break;
        case 'password':
            // Şifre Değiştir'e yönlendir
            const pwdItem = document.querySelector('[data-target="sifre-degistir"]');
            if (pwdItem) pwdItem.click();
            break;
    }
}

// Bilgi kopyala
function accCopyInfo(field) {
    if (!accUserData) return;
    
    let value = '';
    switch(field) {
        case 'username':
            value = accUserData.username;
            break;
        case 'email':
            value = accUserData.email;
            break;
        case 'phone':
            value = accUserData.phone;
            break;
    }
    
    navigator.clipboard.writeText(value).then(() => {
        showMessage('Panoya kopyalandı: ' + value, 'success');
    }).catch(() => {
        showMessage('Kopyalama başarısız', 'error');
    });
}

// Hesabım sayfasını aç
function openHesabim() {
    console.log('🔓 openHesabim fonksiyonu çağrıldı');
    
    // Tüm bölümleri gizle
    const sections = [
        'hesapHareketleriSection', 'hesapHareketleri2Section', 'sifreDegistirSection',
        'gelenKutusuSection', 'raporDetaySection', 'raporDetayGunlukSection',
        'bayiCopKutusuSection', 'kuponYonetimSection', 'kuponlarMod2Section',
        'liveMatchDetailSection', 'liveMatchesSection', 'filterSection'
    ];
    
    sections.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
    
    const matchesSection = document.querySelector('.matches-section');
    if (matchesSection) matchesSection.style.display = 'none';
    
    // Hesabım bölümü göster
    const hesabimSection = document.getElementById('hesabimSection');
    
    if (hesabimSection) {
        hesabimSection.style.display = 'block';
        initHesabim();
    } else {
        console.error('❌ hesabimSection bulunamadı!');
    }
    
    // Nav item'lardan active class'ını kaldır
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => item.classList.remove('active'));
}

// Logout fonksiyonu
function logoutUser() {
    // Tüm session ve local storage temizle
    localStorage.clear();
    sessionStorage.clear();
    
    // Çerezleri temizle
    document.cookie.split(";").forEach(function(c) {
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
    });
    
    // Login sayfasına yönlendir
    window.location.href = 'login.html';
}

// Global fonksiyonları window'a ekle
window.initHesabim = initHesabim;
window.accQuickAction = accQuickAction;
window.accCopyInfo = accCopyInfo;
window.openHesabim = openHesabim;
window.logoutUser = logoutUser;

// Tema geçiş fonksiyonu
function toggleTheme() {
    const themeId = 'darkThemeStylesheet';
    let themeLink = document.getElementById(themeId);
    const themeBtns = [
        document.getElementById('themeToggleBtn'),
        document.getElementById('mobileThemeToggleBtn')
    ];
    if (!themeLink) {
        // Tema 2'ye geç
        themeLink = document.createElement('link');
        themeLink.rel = 'stylesheet';
        themeLink.href = 'dark-theme.css?v=20260214';
        themeLink.id = themeId;
        document.head.appendChild(themeLink);
        document.body.classList.add('dark-mode');
        themeBtns.forEach(btn => { if(btn) btn.textContent = 'Tema 1'; });
        localStorage.setItem('activeTheme', 'dark');
    } else {
        // Tema 1'e dön
        themeLink.parentNode.removeChild(themeLink);
        document.body.classList.remove('dark-mode');
        themeBtns.forEach(btn => { if(btn) btn.textContent = 'Tema 2'; });
        localStorage.removeItem('activeTheme');
    }
}
window.toggleTheme = toggleTheme;

// Sayfa yüklenince tema kontrolü
document.addEventListener('DOMContentLoaded', function() {
    if (localStorage.getItem('activeTheme') === 'dark') {
        window.toggleTheme();
    }
});