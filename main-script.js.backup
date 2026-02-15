// Ana sayfa için JavaScript

// ============================================
// GLOBAL DEĞİŞKENLER VE FONKSİYONLAR
// ============================================

let liveMatchesData = [];
let currentSelectedMatch = null;

// selectSportTab fonksiyonu - Global scope'da tanımlanmalı
function selectSportTab(clickedTab, sportName) {
    console.log('🎯 selectSportTab çağrıldı:', sportName);
    
    // Tüm tablardan active class'ını kaldır
    document.querySelectorAll('.sport-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Seçilen tab'ı aktif yap
    clickedTab.classList.add('active');
    
    // Canlı Bahis seçildiyse
    if (sportName === 'CANLI BAHİS') {
        console.log('📺 CANLI BAHİS modu aktif');
        
        // Sol sidebar'ı canlı maçlar moduna geçir
        const liveSection = document.getElementById('liveMatchesSection');
        const normalSection = document.getElementById('normalMenuSection');
        const filterSection = document.getElementById('filterSection');
        const matchesSection = document.querySelector('.matches-section');
        const detailSection = document.getElementById('liveMatchDetailSection');
        
        console.log('🔍 Element kontrolü:', {
            liveSection: !!liveSection,
            normalSection: !!normalSection,
            filterSection: !!filterSection,
            matchesSection: !!matchesSection
        });
        
        if (liveSection) {
            liveSection.style.display = 'block';
            console.log('✅ liveSection gösterildi');
        } else {
            console.error('❌ liveSection bulunamadı!');
        }
        
        if (normalSection) {
            normalSection.style.display = 'none';
            console.log('✅ normalSection gizlendi');
        }
        
        if (filterSection) filterSection.style.display = 'none';
        if (matchesSection) matchesSection.style.display = 'none';
        if (detailSection) detailSection.style.display = 'none';
        
        // Canlı maçları yükle
        console.log('📥 loadLiveMatches çağrılıyor...');
        loadLiveMatches();
        
        showMessage('Canlı maçlar yükleniyor...', 'info');
    } else {
        // Normal mod - Diğer sporlar için
        console.log('📺 Normal spor modu:', sportName);
        
        const liveSection = document.getElementById('liveMatchesSection');
        const normalSection = document.getElementById('normalMenuSection');
        const filterSection = document.getElementById('filterSection');
        const matchesSection = document.querySelector('.matches-section');
        const detailSection = document.getElementById('liveMatchDetailSection');
        const matchCount = document.getElementById('matchCount');
        
        if (liveSection) liveSection.style.display = 'none';
        if (normalSection) normalSection.style.display = 'block';
        if (filterSection) filterSection.style.display = 'block';
        if (matchesSection) matchesSection.style.display = 'block';
        if (detailSection) detailSection.style.display = 'none';
        
        // Spor türüne göre lig seçeneklerini güncelle
        switch(sportName) {
            case 'FUTBOL':
                if (matchCount) matchCount.textContent = '545';
                updateLeagueOptions('futbol');
                break;
            case 'BASKETBOL':
                if (matchCount) matchCount.textContent = '324';
                updateLeagueOptions('basketbol');
                break;
            case 'VOLEYBOL':
                if (matchCount) matchCount.textContent = '89';
                updateLeagueOptions('voleybol');
                break;
            case 'TENİS':
                if (matchCount) matchCount.textContent = '156';
                updateLeagueOptions('tenis');
                break;
            default:
                if (matchCount) matchCount.textContent = '0';
                updateLeagueOptions('futbol');
        }
        
        showMessage(`${sportName} maçları gösteriliyor`, 'info');
    }
}

// Liga seçeneklerini güncelle
function updateLeagueOptions(sportType) {
    var leagueFilter = document.getElementById('leagueFilter');
    if (!leagueFilter) return;
    
    // Mevcut seçenekleri temizle
    leagueFilter.innerHTML = '<option value="">Tüm Ligler</option>';
    
    var leagues = [];
    switch(sportType) {
        case 'voleybol':
            leagues = [
                'Netherlands - Eerste Divisie',
                'Brazil - Superliga',
                'Poland - PlusLiga',
                'Turkey - Super Lig'
            ];
            break;
        case 'futbol':
            leagues = [
                'Turkey - Super Lig',
                'Turkey - 1. Lig',
                'Turkey - 2. Lig',
                'England - Premier League',
                'Spain - La Liga',
                'Germany - Bundesliga',
                'Italy - Serie A',
                'France - Ligue 1'
            ];
            break;
        case 'basketbol':
            leagues = [
                'Turkey - BSL',
                'Turkey - TBL',
                'NBA',
                'EuroLeague'
            ];
            break;
        case 'tenis':
            leagues = [
                'ATP Tour',
                'WTA Tour',
                'ATP Challenger'
            ];
            break;
        default:
            leagues = [
                'Turkey - Super Lig',
                'Turkey - 1. Lig'
            ];
    }
    
    // Yeni seçenekleri ekle
    leagues.forEach(function(league) {
        var option = document.createElement('option');
        option.value = league.toLowerCase().replace(/\s+/g, '-');
        option.textContent = league;
        leagueFilter.appendChild(option);
    });
}

// Mesaj gösterme
function showMessage(message, type) {
    // Eğer zaten bir mesaj varsa, onu kaldır
    const existingMessage = document.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // Yeni mesaj elementi oluştur
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    // Mesaj stilini ekle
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
    
    // Sayfaya ekle
    document.body.appendChild(messageDiv);
    
    // 3 saniye sonra mesajı kaldır
    setTimeout(() => {
        messageDiv.remove();
    }, 3000);
}

// Bahis ekleme fonksiyonu (HTML onclick'lerden çağrılır)
function addBet(matchName, betType, odd) {
    console.log('Bahis eklendi:', matchName, betType, odd);
    showMessage(`${matchName} - ${betType} (${odd}) kupona eklendi!`, 'success');
}

// ============================================
// CANLI BAHİS FONKSİYONLARI
// ============================================

// Canlı maçları yükle
async function loadLiveMatches() {
    console.log('🔄 loadLiveMatches başladı');
    try {
        console.log('📡 Fetching live_matches.json...');
        const response = await fetch('live_matches.json');
        console.log('📡 Response status:', response.status);
        
        const data = await response.json();
        console.log('📊 Data alındı:', data);
        
        liveMatchesData = data.matches || [];
        console.log('✅ liveMatchesData güncellendi, maç sayısı:', liveMatchesData.length);
        
        displayLiveMatches();
        return liveMatchesData;
    } catch (error) {
        console.error('❌ Canlı maçlar yüklenemedi:', error);
        showMessage('Canlı maçlar yüklenirken hata oluştu: ' + error.message, 'error');
        return [];
    }
}

// Canlı maçları göster
function displayLiveMatches() {
    console.log('🖼️ displayLiveMatches başladı');
    const listContainer = document.getElementById('liveMatchesList');
    
    if (!listContainer) {
        console.error('❌ liveMatchesList elementi bulunamadı!');
        return;
    }
    
    console.log('✅ liveMatchesList bulundu');
    
    listContainer.innerHTML = '';
    
    if (liveMatchesData.length === 0) {
        console.warn('⚠️ Maç verisi yok');
        listContainer.innerHTML = '<div style="padding: 20px; text-align: center; color: #666;">Şu anda canlı maç bulunmuyor</div>';
        return;
    }
    
    console.log(`📋 ${liveMatchesData.length} maç render ediliyor...`);
    
    liveMatchesData.forEach((match, index) => {
        console.log(`  ${index + 1}. ${match.home_team} - ${match.away_team}`);
        const matchEl = createLiveMatchElement(match);
        listContainer.appendChild(matchEl);
    });
    
    console.log('✅ Tüm maçlar render edildi');
}

// Canlı maç element'i oluştur
function createLiveMatchElement(match) {
    const div = document.createElement('div');
    div.className = 'live-match-item';
    div.dataset.matchId = match.id;
    
    div.innerHTML = `
        <div class="live-match-header" onclick="toggleLiveMatchOdds('${match.id}')">
            <div class="live-match-info">
                <div class="live-match-league">${match.league}</div>
                <div class="live-match-teams">${match.home_team} - ${match.away_team}</div>
            </div>
            <div style="display: flex; align-items: center;">
                <span class="live-match-score">${match.score}</span>
                <span class="live-match-time">${match.time}</span>
                <span class="live-match-toggle" id="toggle-${match.id}">+</span>
            </div>
        </div>
        <div class="live-match-odds" id="odds-${match.id}">
            <div class="live-odds-grid">
                <div class="live-odd-btn" onclick="addLiveBet('${match.id}', '1', ${match.odds['1']})">
                    <span class="live-odd-label">1</span>
                    <span class="live-odd-value">${match.odds['1'].toFixed(2)}</span>
                </div>
                <div class="live-odd-btn" onclick="addLiveBet('${match.id}', 'X', ${match.odds['X']})">
                    <span class="live-odd-label">X</span>
                    <span class="live-odd-value">${match.odds['X'].toFixed(2)}</span>
                </div>
                <div class="live-odd-btn" onclick="addLiveBet('${match.id}', '2', ${match.odds['2']})">
                    <span class="live-odd-label">2</span>
                    <span class="live-odd-value">${match.odds['2'].toFixed(2)}</span>
                </div>
            </div>
            <button class="btn btn-info btn-block" style="margin-top: 8px;" onclick="showLiveMatchDetail('${match.id}')">
                Tüm Oranları Gör
            </button>
        </div>
    `;
    
    return div;
}

// Canlı maç oranlarını aç/kapat
function toggleLiveMatchOdds(matchId) {
    const oddsEl = document.getElementById(`odds-${matchId}`);
    const toggleEl = document.getElementById(`toggle-${matchId}`);
    
    if (!oddsEl || !toggleEl) return;
    
    // Tüm diğer açık maçları kapat
    document.querySelectorAll('.live-match-odds.show').forEach(el => {
        if (el.id !== `odds-${matchId}`) {
            el.classList.remove('show');
        }
    });
    
    document.querySelectorAll('.live-match-toggle.expanded').forEach(el => {
        if (el.id !== `toggle-${matchId}`) {
            el.classList.remove('expanded');
        }
    });
    
    // Bu maçı aç/kapat
    oddsEl.classList.toggle('show');
    toggleEl.classList.toggle('expanded');
}

// Canlı bahis ekle
function addLiveBet(matchId, betType, odd) {
    const match = liveMatchesData.find(m => m.id === matchId);
    if (!match) return;
    
    const betText = `${match.home_team} - ${match.away_team} | ${betType}`;
    
    // Parent window'daki addBet fonksiyonunu çağır (eğer varsa)
    if (typeof addBet === 'function') {
        addBet(betText, betType, odd);
    }
    
    // Görsel feedback
    event.target.closest('.live-odd-btn').classList.add('selected');
    setTimeout(() => {
        event.target.closest('.live-odd-btn').classList.remove('selected');
    }, 300);
    
    showMessage(`${betText} - Oran: ${odd} kupona eklendi`, 'success');
}

// Canlı maç detayını göster
function showLiveMatchDetail(matchId) {
    const match = liveMatchesData.find(m => m.id === matchId);
    if (!match) return;
    
    currentSelectedMatch = match;
    
    // Filtreleme ve maç listesini gizle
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

// Canlı maç detayını render et
function renderLiveMatchDetail(match) {
    const titleEl = document.getElementById('matchDetailTitle');
    const contentEl = document.getElementById('liveMatchDetailContent');
    
    if (titleEl) {
        titleEl.textContent = `${match.home_team} - ${match.away_team}`;
    }
    
    if (!contentEl) return;
    
    let html = `
        <div class="match-detail-score">
            <div class="match-detail-teams">${match.home_team} vs ${match.away_team}</div>
            <div class="match-detail-score-value">${match.score}</div>
            <div class="match-detail-time">⏱ ${match.time} | ${match.league}</div>
        </div>
    `;
    
    // Detaylı oranları göster
    if (match.detailed_odds) {
        for (const [category, odds] of Object.entries(match.detailed_odds)) {
            html += `
                <div class="odds-category">
                    <div class="odds-category-title">${category}</div>
                    <div class="odds-category-content">
                        <div class="odds-row">
            `;
            
            for (const [betType, odd] of Object.entries(odds)) {
                html += `
                    <div class="odd-box" onclick="addLiveBet('${match.id}', '${betType}', ${odd})">
                        <div class="odd-box-label">${betType}</div>
                        <div class="odd-box-value">${odd.toFixed(2)}</div>
                    </div>
                `;
            }
            
            html += `
                        </div>
                    </div>
                </div>
            `;
        }
    } else {
        // Sadece temel oranlar varsa
        html += `
            <div class="odds-category">
                <div class="odds-category-title">Maç Sonucu</div>
                <div class="odds-category-content">
                    <div class="odds-row">
                        <div class="odd-box" onclick="addLiveBet('${match.id}', '1', ${match.odds['1']})">
                            <div class="odd-box-label">1 (Ev Sahibi)</div>
                            <div class="odd-box-value">${match.odds['1'].toFixed(2)}</div>
                        </div>
                        <div class="odd-box" onclick="addLiveBet('${match.id}', 'X', ${match.odds['X']})">
                            <div class="odd-box-label">X (Beraberlik)</div>
                            <div class="odd-box-value">${match.odds['X'].toFixed(2)}</div>
                        </div>
                        <div class="odd-box" onclick="addLiveBet('${match.id}', '2', ${match.odds['2']})">
                            <div class="odd-box-label">2 (Deplasman)</div>
                            <div class="odd-box-value">${match.odds['2'].toFixed(2)}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    contentEl.innerHTML = html;
}

// Canlı maç detayını kapat
function closeLiveMatchDetail() {
    const filterSection = document.getElementById('filterSection');
    const matchesSection = document.querySelector('.matches-section');
    const detailSection = document.getElementById('liveMatchDetailSection');
    
    if (detailSection) detailSection.style.display = 'none';
    if (filterSection) filterSection.style.display = 'block';
    if (matchesSection) matchesSection.style.display = 'block';
    
    currentSelectedMatch = null;
}

// Global scope'a ekle
window.selectSportTab = selectSportTab;
window.updateLeagueOptions = updateLeagueOptions;
window.toggleLiveMatchOdds = toggleLiveMatchOdds;
window.addLiveBet = addLiveBet;
window.showLiveMatchDetail = showLiveMatchDetail;
window.closeLiveMatchDetail = closeLiveMatchDetail;
window.loadLiveMatches = loadLiveMatches;
window.addBet = addBet;
window.showMessage = showMessage;

// ============================================
// DOMContentLoaded - Sayfa yüklendiğinde
// ============================================

// Sayfa yüklendiğinde kontroller
document.addEventListener('DOMContentLoaded', function() {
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
    
    // Kullanıcı bilgilerini göster
    const username = localStorage.getItem('username');
    const currentUsernameElement = document.querySelector('.current-username');
    const mobileUsernameElement = document.querySelector('.mobile-username');
    
    if (currentUsernameElement && username) {
        currentUsernameElement.textContent = username;
    }
    
    if (mobileUsernameElement && username) {
        mobileUsernameElement.textContent = username;
    }
    
    // Header butonları
    setupHeaderButtons();
    
    initializeBettingSystem();
    initializeFilterEvents();
});

// Header butonları kurulumu
function setupHeaderButtons() {
    const kuponlarimBtn = document.getElementById('kuponlarimBtn');
    const hesabimBtn = document.getElementById('hesabimBtn');
    const cikisBtn = document.getElementById('cikisBtn');
    
    // Desktop butonlar
    if (kuponlarimBtn) {
        kuponlarimBtn.addEventListener('click', function(e) {
            e.preventDefault();
            // Yeni sekmede kuponlar sayfası açılacak
            const kuponlarWindow = window.open('about:blank', '_blank');
            kuponlarWindow.document.write('<html><head><title>Kuponlarım</title></head><body><h1>Kuponlarım Sayfası</h1><p>Bu sayfa henüz hazırlanmaktadır...</p></body></html>');
            showMessage('Kuponlar sayfası yeni sekmede açılıyor...', 'info');
        });
    }
    
    if (hesabimBtn) {
        hesabimBtn.addEventListener('click', function(e) {
            e.preventDefault();
            showMessage('Hesap sayfasına yönlendiriliyor...', 'info');
            setTimeout(() => {
                alert('Hesap sayfası henüz hazır değil!');
            }, 1000);
        });
    }
    
    if (cikisBtn) {
        cikisBtn.addEventListener('click', function(e) {
            e.preventDefault();
            logout();
        });
    }
    
    // Mobile menu
    setupMobileMenu();
}

// Mobile menu kurulumu
function setupMobileMenu() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const mobileDropdown = document.getElementById('mobileDropdown');
    const mobileKuponlarimBtn = document.getElementById('mobileKuponlarimBtn');
    const mobileHesabimBtn = document.getElementById('mobileHesabimBtn');
    const mobileCikisBtn = document.getElementById('mobileCikisBtn');
    
    // Mobile menu toggle
    if (mobileMenuToggle && mobileDropdown) {
        mobileMenuToggle.addEventListener('click', function() {
            mobileDropdown.classList.toggle('show');
        });
        
        // Dışarı tıklayınca kapat
        document.addEventListener('click', function(e) {
            if (!mobileMenuToggle.contains(e.target) && !mobileDropdown.contains(e.target)) {
                mobileDropdown.classList.remove('show');
            }
        });
    }
    
    // Mobile menu butonları
    if (mobileKuponlarimBtn) {
        mobileKuponlarimBtn.addEventListener('click', function(e) {
            e.preventDefault();
            const kuponlarWindow = window.open('about:blank', '_blank');
            kuponlarWindow.document.write('<html><head><title>Kuponlarım</title></head><body><h1>Kuponlarım Sayfası</h1><p>Bu sayfa henüz hazırlanmaktadır...</p></body></html>');
            mobileDropdown.classList.remove('show');
        });
    }
    
    if (mobileHesabimBtn) {
        mobileHesabimBtn.addEventListener('click', function(e) {
            e.preventDefault();
            alert('Hesap sayfası henüz hazır değil!');
            mobileDropdown.classList.remove('show');
        });
    }
    
    if (mobileCikisBtn) {
        mobileCikisBtn.addEventListener('click', function(e) {
            e.preventDefault();
            logout();
            mobileDropdown.classList.remove('show');
        });
    }
}

// Logout fonksiyonu
function logout() {
    if (confirm('Çıkış yapmak istediğinizden emin misiniz?')) {
        // Kullanıcı verilerini temizle
        localStorage.removeItem('user_logged_in');
        localStorage.removeItem('username');
        localStorage.removeItem('user_gsm');
        localStorage.removeItem('login_time');
        
        showMessage('Çıkış yapılıyor...', 'info');
        
        // Login sayfasına yönlendir
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1000);
    }
}

// Bahis sistemi fonksiyonları
function initializeBettingSystem() {
    // Oran buttonlarına click event ekle
    const oddsButtons = document.querySelectorAll('.odds');
    oddsButtons.forEach(button => {
        button.addEventListener('click', function() {
            toggleOddsSelection(this);
        });
    });
    
    // Sol menü navigation
    setupSidebarNavigation();
    
    // İlk yüklemede CANLI BAHİS aktif, filtreyi göster
    setTimeout(() => {
        const filterSection = document.getElementById('filterSection');
        if (filterSection) {
            filterSection.style.display = 'block';
            const matchCount = document.getElementById('matchCount');
            if (matchCount) matchCount.textContent = '1247';
            // Filtreleme event'lerini başlat
            initializeFilterEvents();
        }
    }, 100);
    
    // Kupon butonları
    const templateBtn = document.querySelector('.btn-template');
    const checkBtn = document.querySelector('.btn-check');
    
    if (templateBtn) {
        templateBtn.addEventListener('click', clearCoupon);
    }
    
    if (checkBtn) {
        checkBtn.addEventListener('click', confirmCoupon);
    }
}

// Oran seçimi
function toggleOddsSelection(button) {
    if (button.classList.contains('selected')) {
        button.classList.remove('selected');
        button.style.background = '#f8f8f8';
        button.style.color = '#333';
    } else {
        button.classList.add('selected');
        button.style.background = '#4CAF50';
        button.style.color = 'white';
    }
    
    updateCouponSummary();
}

// Sol sidebar navigation kurulumu
function setupSidebarNavigation() {
    const navItems = document.querySelectorAll('.nav-item[data-target]');
    const sectionTitles = document.querySelectorAll('.section-title');
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const target = this.getAttribute('data-target');
            
            // Aktif item işaretleme
            navItems.forEach(nav => {
                nav.classList.remove('active');
            });
            
            this.classList.add('active');
            
            // İlgili sayfaya yönlendirme simülasyonu
            handleNavigation(target, this.textContent);
        });
    });
    
    // Section title'lara da tıklanabilirlik ekleme
    sectionTitles.forEach(title => {
        title.addEventListener('click', function() {
            if (this.classList.contains('video-section')) {
                showMessage('Video bölümü açılıyor...', 'info');
            } else {
                // Section collapse/expand özelliği eklenebilir
                const section = this.parentElement;
                const items = section.querySelectorAll('.nav-item');
                items.forEach(item => {
                    if (item.style.display === 'none') {
                        item.style.display = 'block';
                    } else {
                        item.style.display = 'none';
                    }
                });
            }
        });
    });
}

// Navigation handling
function handleNavigation(target, title) {
    showMessage(`${title} sayfasına yönlendiriliyor...`, 'info');
    
    // Her farklı target için farklı işlemler yapılabilir
    switch(target) {
        case 'bayi-cop-kutusu':
            console.log('Bayi Çöp Kutusu sayfası');
            break;
        case 'kuponlar-mod1':
            console.log('Kuponlar Mod 1 sayfası');
            break;
        case 'kuponlar-mod2':
            console.log('Kuponlar Mod 2 sayfası');
            break;
        case 'kazanan-kuponlar':
            console.log('Kazanan Kuponlar sayfası');
            break;
        case 'devam-eden-kuponlar':
            console.log('Devam Eden Kuponlar sayfası');
            break;
        case 'hesap-hareketleri1':
            console.log('Hesap Hareketleri 1 sayfası');
            break;
        case 'hesap-hareketleri2':
            console.log('Hesap Hareketleri 2 sayfası');
            break;
        case 'rapor-detay':
            console.log('Rapor Detay sayfası');
            break;
        case 'rapor-detay-gunluk':
            console.log('Rapor Detay Günlük sayfası');
            break;
        case 'sifre-degistir':
            console.log('Şifre Değiştir sayfası');
            break;
        case 'gelen-kutusu':
            console.log('Gelen Kutusu sayfası');
            break;
        default:
            console.log('Bilinmeyen sayfa:', target);
    }
}

// Aktif menü ayarlama
function setActiveNavItem(item) {
    // Tüm itemlerden active sınıfını kaldır
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
    });
    
    // Tıklanan itema active ekle
    item.classList.add('active');
}

// Kupon özeti güncelleme
function updateCouponSummary() {
    const selectedOdds = document.querySelectorAll('.odds.selected');
    const checkBtn = document.querySelector('.btn-check');
    
    if (checkBtn) {
        checkBtn.textContent = `✅ ONAYLA (${selectedOdds.length})`;
    }
    
    // Toplam oran hesaplama
    let totalOdds = 1;
    selectedOdds.forEach(odd => {
        const oddValue = parseFloat(odd.textContent);
        if (!isNaN(oddValue)) {
            totalOdds *= oddValue;
        }
    });
    
    // Kazanç hesaplama (1 TL bahis varsayımı)
    const potentialWin = (totalOdds * 1).toFixed(2);
    
    // Özet güncelleme
    const summaryRows = document.querySelectorAll('.summary-row span:last-child');
    if (summaryRows.length >= 2) {
        summaryRows[1].textContent = selectedOdds.length > 0 ? potentialWin : '0.00';
    }
}

// Bahis ekleme fonksiyonu (HTML onclick'lerden çağrılır)
function addBet(matchName, betType, odd) {
    console.log('Bahis eklendi:', matchName, betType, odd);
    showMessage(`${matchName} - ${betType} (${odd}) kupona eklendi!`, 'success');
}

// Global scope'a ekle
window.addBet = addBet;

// Kupon temizleme
function clearCoupon() {
    const selectedOdds = document.querySelectorAll('.odds.selected');
    selectedOdds.forEach(odd => {
        odd.classList.remove('selected');
        odd.style.background = '#f8f8f8';
        odd.style.color = '#333';
    });
    
    updateCouponSummary();
    
    showMessage('Kupon temizlendi!', 'info');
}

// Kupon onaylama
function confirmCoupon() {
    const selectedOdds = document.querySelectorAll('.odds.selected');
    
    if (selectedOdds.length === 0) {
        showMessage('Lütfen en az bir maç seçiniz!', 'error');
        return;
    }
    
    // Kupon onaylama simülasyonu
    showMessage(`${selectedOdds.length} maçlı kuponunuz onaylandı!`, 'success');
    
    // Kuponu temizle
    setTimeout(() => {
        clearCoupon();
    }, 2000);
}

// Mesaj gösterme
function showMessage(message, type) {
    // Eğer zaten bir mesaj varsa, onu kaldır
    const existingMessage = document.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // Yeni mesaj elementi oluştur
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    // Mesaj stilini ekle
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
    
    // Sayfaya ekle
    document.body.appendChild(messageDiv);
    
    // 3 saniye sonra mesajı kaldır
    setTimeout(() => {
        messageDiv.remove();
    }, 3000);
}

// Sport tab değiştirme
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', function() {
        // Aktif tab işaretleme
        document.querySelectorAll('.tab').forEach(t => {
            t.style.background = '#f0f0f0';
        });
        
        this.style.background = '#4CAF50';
        this.style.color = 'white';
        
        showMessage(`${this.textContent} seçildi`, 'info');
    });
}

// Sporlar tab seçimi (inline onclick için)
function selectSportTab(clickedTab, sportName) {
    console.log('Tab selected:', sportName);
    
    // Tüm tablardan active class'ını kaldır
    document.querySelectorAll('.sport-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Seçilen tab'ı aktif yap
    clickedTab.classList.add('active');
    
    // Filtreleme alanını göster
    const filterSection = document.getElementById('filterSection');
    const matchCount = document.getElementById('matchCount');
    
    if (filterSection) {
        filterSection.style.display = 'block';
        
        // Spor türüne göre maç sayısını güncelle
        switch(sportName) {
            case 'CANLI BAHİS':
                if (matchCount) matchCount.textContent = '1247';
                break;
            case 'FUTBOL':
                if (matchCount) matchCount.textContent = '545';
                break;
            case 'BASKETBOL':
                if (matchCount) matchCount.textContent = '324';
                break;
            case 'VOLEYBOL':
                if (matchCount) matchCount.textContent = '89';
                break;
            case 'TENİS':
                if (matchCount) matchCount.textContent = '156';
                break;
            default:
                if (matchCount) matchCount.textContent = '0';
        }
        
        showMessage(`${sportName} maçları gösteriliyor`, 'info');
    }
}

// Filtreleme alanını gösterme
function showFilterSection(selectedTab) {
    console.log('showFilterSection called with tab:', selectedTab.textContent); // Debug log
    
    const filterSection = document.getElementById('filterSection');
    const matchCount = document.getElementById('matchCount');
    
    if (filterSection) {
        console.log('Filter section found, showing it'); // Debug log
        filterSection.style.display = 'block';
        
        // Seçilen spor türüne göre maç sayısını güncelle
        // Text'i doğru şekilde al (span içindeki text'i)
        const textSpan = selectedTab.querySelector('span:last-child');
        const sportText = textSpan ? textSpan.textContent.trim() : selectedTab.textContent.trim();
        
        console.log('Sport text:', sportText); // Debug log
        
        switch(sportText) {
            case 'CANLI BAHİS':
                if (matchCount) matchCount.textContent = '1247';
                break;
            case 'FUTBOL':
                if (matchCount) matchCount.textContent = '545';
                break;
            case 'BASKETBOL':
                if (matchCount) matchCount.textContent = '324';
                break;
            case 'VOLEYBOL':
                if (matchCount) matchCount.textContent = '89';
                break;
            case 'TENİS':
                if (matchCount) matchCount.textContent = '156';
                break;
            default:
                if (matchCount) matchCount.textContent = '0';
        }
        
        showMessage(`${sportText} maçları gösteriliyor`, 'info');
        
        // Filtreleme alanı için event listener'ları ekle
        initializeFilterEvents();
}

// Filtreleme alanı event listener'ları
function initializeFilterEvents() {
    const filterInput = document.querySelector('.filter-input');
    const dateFilter = document.getElementById('dateFilter');
    const timeFilter = document.getElementById('timeFilter');
    const leagueFilter = document.getElementById('leagueFilter');
    const clearBtn = document.querySelector('.filter-clear-btn');
    
    // Arama input'u
    if (filterInput) {
        filterInput.addEventListener('input', function() {
            console.log('Arama:', this.value);
            // Burada arama filtrelemesi yapılacak
        });
    }
    
    // Tarih filtresi
    if (dateFilter) {
        dateFilter.addEventListener('change', function() {
            console.log('Tarih filtre değişti:', this.value);
            if (this.value) {
                console.log(`${this.options[this.selectedIndex].text} seçildi`);
            }
        });
    }
    
    // Saat filtresi
    if (timeFilter) {
        timeFilter.addEventListener('change', function() {
            console.log('Saat filtre değişti:', this.value);
            if (this.value) {
                console.log(`${this.options[this.selectedIndex].text} seçildi`);
            }
        });
    }
    
    // Liga filtresi
    if (leagueFilter) {
        leagueFilter.addEventListener('change', function() {
            console.log('Liga filtre değişti:', this.value);
            if (this.value) {
                console.log(`${this.options[this.selectedIndex].text} seçildi`);
            }
        });
    }
    
    // Temizleme butonu
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            // Tüm filtreleri temizle
            if (filterInput) filterInput.value = '';
            if (dateFilter) dateFilter.selectedIndex = 0;
            if (timeFilter) timeFilter.selectedIndex = 0;
            if (leagueFilter) leagueFilter.selectedIndex = 0;
            
            console.log('Filtreler temizlendi');
        });
    }
}

// ============================================
// CANLI BAHİS FONKSİYONLARI
// ============================================

let liveMatchesData = [];
let currentSelectedMatch = null;

// Canlı maçları yükle
async function loadLiveMatches() {
    console.log('🔄 loadLiveMatches başladı');
    try {
        console.log('📡 Fetching live_matches.json...');
        const response = await fetch('live_matches.json');
        console.log('📡 Response status:', response.status);
        
        const data = await response.json();
        console.log('📊 Data alındı:', data);
        
        liveMatchesData = data.matches || [];
        console.log('✅ liveMatchesData güncellendi, maç sayısı:', liveMatchesData.length);
        
        displayLiveMatches();
        return liveMatchesData;
    } catch (error) {
        console.error('❌ Canlı maçlar yüklenemedi:', error);
        showMessage('Canlı maçlar yüklenirken hata oluştu: ' + error.message, 'error');
        return [];
    }
}

// Canlı maçları göster
function displayLiveMatches() {
    console.log('🖼️ displayLiveMatches başladı');
    const listContainer = document.getElementById('liveMatchesList');
    
    if (!listContainer) {
        console.error('❌ liveMatchesList elementi bulunamadı!');
        return;
    }
    
    console.log('✅ liveMatchesList bulundu');
    
    listContainer.innerHTML = '';
    
    if (liveMatchesData.length === 0) {
        console.warn('⚠️ Maç verisi yok');
        listContainer.innerHTML = '<div style="padding: 20px; text-align: center; color: #666;">Şu anda canlı maç bulunmuyor</div>';
        return;
    }
    
    console.log(`📋 ${liveMatchesData.length} maç render ediliyor...`);
    
    liveMatchesData.forEach((match, index) => {
        console.log(`  ${index + 1}. ${match.home_team} - ${match.away_team}`);
        const matchEl = createLiveMatchElement(match);
        listContainer.appendChild(matchEl);
    });
    
    console.log('✅ Tüm maçlar render edildi');
}

// Canlı maç element'i oluştur
function createLiveMatchElement(match) {
    const div = document.createElement('div');
    div.className = 'live-match-item';
    div.dataset.matchId = match.id;
    
    div.innerHTML = `
        <div class="live-match-header" onclick="toggleLiveMatchOdds('${match.id}')">
            <div class="live-match-info">
                <div class="live-match-league">${match.league}</div>
                <div class="live-match-teams">${match.home_team} - ${match.away_team}</div>
            </div>
            <div style="display: flex; align-items: center;">
                <span class="live-match-score">${match.score}</span>
                <span class="live-match-time">${match.time}</span>
                <span class="live-match-toggle" id="toggle-${match.id}">+</span>
            </div>
        </div>
        <div class="live-match-odds" id="odds-${match.id}">
            <div class="live-odds-grid">
                <div class="live-odd-btn" onclick="addLiveBet('${match.id}', '1', ${match.odds['1']})">
                    <span class="live-odd-label">1</span>
                    <span class="live-odd-value">${match.odds['1'].toFixed(2)}</span>
                </div>
                <div class="live-odd-btn" onclick="addLiveBet('${match.id}', 'X', ${match.odds['X']})">
                    <span class="live-odd-label">X</span>
                    <span class="live-odd-value">${match.odds['X'].toFixed(2)}</span>
                </div>
                <div class="live-odd-btn" onclick="addLiveBet('${match.id}', '2', ${match.odds['2']})">
                    <span class="live-odd-label">2</span>
                    <span class="live-odd-value">${match.odds['2'].toFixed(2)}</span>
                </div>
            </div>
            <button class="btn btn-info btn-block" style="margin-top: 8px;" onclick="showLiveMatchDetail('${match.id}')">
                Tüm Oranları Gör
            </button>
        </div>
    `;
    
    return div;
}

// Canlı maç oranlarını aç/kapat
function toggleLiveMatchOdds(matchId) {
    const oddsEl = document.getElementById(`odds-${matchId}`);
    const toggleEl = document.getElementById(`toggle-${matchId}`);
    
    if (!oddsEl || !toggleEl) return;
    
    // Tüm diğer açık maçları kapat
    document.querySelectorAll('.live-match-odds.show').forEach(el => {
        if (el.id !== `odds-${matchId}`) {
            el.classList.remove('show');
        }
    });
    
    document.querySelectorAll('.live-match-toggle.expanded').forEach(el => {
        if (el.id !== `toggle-${matchId}`) {
            el.classList.remove('expanded');
        }
    });
    
    // Bu maçı aç/kapat
    oddsEl.classList.toggle('show');
    toggleEl.classList.toggle('expanded');
}

// Canlı bahis ekle
function addLiveBet(matchId, betType, odd) {
    const match = liveMatchesData.find(m => m.id === matchId);
    if (!match) return;
    
    const betText = `${match.home_team} - ${match.away_team} | ${betType}`;
    
    // Parent window'daki addBet fonksiyonunu çağır (eğer varsa)
    if (typeof addBet === 'function') {
        addBet(betText, betType, odd);
    }
    
    // Görsel feedback
    event.target.closest('.live-odd-btn').classList.add('selected');
    setTimeout(() => {
        event.target.closest('.live-odd-btn').classList.remove('selected');
    }, 300);
    
    showMessage(`${betText} - Oran: ${odd} kupona eklendi`, 'success');
}

// Canlı maç detayını göster
function showLiveMatchDetail(matchId) {
    const match = liveMatchesData.find(m => m.id === matchId);
    if (!match) return;
    
    currentSelectedMatch = match;
    
    // Filtreleme ve maç listesini gizle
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

// Canlı maç detayını render et
function renderLiveMatchDetail(match) {
    const titleEl = document.getElementById('matchDetailTitle');
    const contentEl = document.getElementById('liveMatchDetailContent');
    
    if (titleEl) {
        titleEl.textContent = `${match.home_team} - ${match.away_team}`;
    }
    
    if (!contentEl) return;
    
    let html = `
        <div class="match-detail-score">
            <div class="match-detail-teams">${match.home_team} vs ${match.away_team}</div>
            <div class="match-detail-score-value">${match.score}</div>
            <div class="match-detail-time">⏱ ${match.time} | ${match.league}</div>
        </div>
    `;
    
    // Detaylı oranları göster
    if (match.detailed_odds) {
        for (const [category, odds] of Object.entries(match.detailed_odds)) {
            html += `
                <div class="odds-category">
                    <div class="odds-category-title">${category}</div>
                    <div class="odds-category-content">
                        <div class="odds-row">
            `;
            
            for (const [betType, odd] of Object.entries(odds)) {
                html += `
                    <div class="odd-box" onclick="addLiveBet('${match.id}', '${betType}', ${odd})">
                        <div class="odd-box-label">${betType}</div>
                        <div class="odd-box-value">${odd.toFixed(2)}</div>
                    </div>
                `;
            }
            
            html += `
                        </div>
                    </div>
                </div>
            `;
        }
    } else {
        // Sadece temel oranlar varsa
        html += `
            <div class="odds-category">
                <div class="odds-category-title">Maç Sonucu</div>
                <div class="odds-category-content">
                    <div class="odds-row">
                        <div class="odd-box" onclick="addLiveBet('${match.id}', '1', ${match.odds['1']})">
                            <div class="odd-box-label">1 (Ev Sahibi)</div>
                            <div class="odd-box-value">${match.odds['1'].toFixed(2)}</div>
                        </div>
                        <div class="odd-box" onclick="addLiveBet('${match.id}', 'X', ${match.odds['X']})">
                            <div class="odd-box-label">X (Beraberlik)</div>
                            <div class="odd-box-value">${match.odds['X'].toFixed(2)}</div>
                        </div>
                        <div class="odd-box" onclick="addLiveBet('${match.id}', '2', ${match.odds['2']})">
                            <div class="odd-box-label">2 (Deplasman)</div>
                            <div class="odd-box-value">${match.odds['2'].toFixed(2)}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    contentEl.innerHTML = html;
}

// Canlı maç detayını kapat
function closeLiveMatchDetail() {
    const filterSection = document.getElementById('filterSection');
    const matchesSection = document.querySelector('.matches-section');
    const detailSection = document.getElementById('liveMatchDetailSection');
    
    if (detailSection) detailSection.style.display = 'none';
    if (filterSection) filterSection.style.display = 'block';
    if (matchesSection) matchesSection.style.display = 'block';
    
    currentSelectedMatch = null;
}

// selectSportTab fonksiyonu - Global scope'da tanımlanmalı
function selectSportTab(clickedTab, sportName) {
    console.log('🎯 selectSportTab çağrıldı:', sportName);
    
    // Tüm tablardan active class'ını kaldır
    document.querySelectorAll('.sport-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Seçilen tab'ı aktif yap
    clickedTab.classList.add('active');
    
    // Canlı Bahis seçildiyse
    if (sportName === 'CANLI BAHİS') {
        console.log('📺 CANLI BAHİS modu aktif');
        
        // Sol sidebar'ı canlı maçlar moduna geçir
        const liveSection = document.getElementById('liveMatchesSection');
        const normalSection = document.getElementById('normalMenuSection');
        const filterSection = document.getElementById('filterSection');
        const matchesSection = document.querySelector('.matches-section');
        const detailSection = document.getElementById('liveMatchDetailSection');
        
        console.log('🔍 Element kontrolü:', {
            liveSection: !!liveSection,
            normalSection: !!normalSection,
            filterSection: !!filterSection,
            matchesSection: !!matchesSection
        });
        
        if (liveSection) {
            liveSection.style.display = 'block';
            console.log('✅ liveSection gösterildi');
        } else {
            console.error('❌ liveSection bulunamadı!');
        }
        
        if (normalSection) {
            normalSection.style.display = 'none';
            console.log('✅ normalSection gizlendi');
        }
        
        if (filterSection) filterSection.style.display = 'none';
        if (matchesSection) matchesSection.style.display = 'none';
        if (detailSection) detailSection.style.display = 'none';
        
        // Canlı maçları yükle
        console.log('📥 loadLiveMatches çağrılıyor...');
        loadLiveMatches();
        
        showMessage('Canlı maçlar yükleniyor...', 'info');
    } else {
        // Normal mod - Diğer sporlar için
        console.log('📺 Normal spor modu:', sportName);
        
        const liveSection = document.getElementById('liveMatchesSection');
        const normalSection = document.getElementById('normalMenuSection');
        const filterSection = document.getElementById('filterSection');
        const matchesSection = document.querySelector('.matches-section');
        const detailSection = document.getElementById('liveMatchDetailSection');
        const matchCount = document.getElementById('matchCount');
        
        if (liveSection) liveSection.style.display = 'none';
        if (normalSection) normalSection.style.display = 'block';
        if (filterSection) filterSection.style.display = 'block';
        if (matchesSection) matchesSection.style.display = 'block';
        if (detailSection) detailSection.style.display = 'none';
        
        // Spor türüne göre lig seçeneklerini güncelle
        switch(sportName) {
            case 'FUTBOL':
                if (matchCount) matchCount.textContent = '545';
                updateLeagueOptions('futbol');
                break;
            case 'BASKETBOL':
                if (matchCount) matchCount.textContent = '324';
                updateLeagueOptions('basketbol');
                break;
            case 'VOLEYBOL':
                if (matchCount) matchCount.textContent = '89';
                updateLeagueOptions('voleybol');
                break;
            case 'TENİS':
                if (matchCount) matchCount.textContent = '156';
                updateLeagueOptions('tenis');
                break;
            default:
                if (matchCount) matchCount.textContent = '0';
                updateLeagueOptions('futbol');
        }
        
        showMessage(`${sportName} maçları gösteriliyor`, 'info');
    }
}

// Global scope'a ekle
window.selectSportTab = selectSportTab;

// Liga seçeneklerini güncelle
function updateLeagueOptions(sportType) {
    var leagueFilter = document.getElementById('leagueFilter');
    if (!leagueFilter) return;
    
    // Mevcut seçenekleri temizle
    leagueFilter.innerHTML = '<option value="">Tüm Ligler</option>';
    
    var leagues = [];
    switch(sportType) {
        case 'voleybol':
            leagues = [
                'Netherlands - Eerste Divisie',
                'Brazil - Superliga',
                'Poland - PlusLiga',
                'Turkey - Super Lig',
                'Czech Republic - Extraliga Women',
                'Finland - Mestaruusliiga',
                'Italy - Serie A2 Women - Winners stage',
                'Turkey - 1. Lig',
                'Italy - Serie A2 Women - Losers stage',
                'France - Ligue A',
                'Finland - Mestaruusliiga Women',
                'Norway - Eliteserien Women',
                'Sweden - Elitserien',
                'Norway - Eliteserien',
                'Italy - Serie A1 Women',
                'Kazakhstan - National League',
                'Belgium - Volley League Women',
                'Portugal - 1. Divisao Women',
                'Sweden - Elitserien Women'
            ];
            break;
        case 'futbol':
            leagues = [
                'Turkey - Super Lig',
                'Turkey - 1. Lig',
                'Turkey - 2. Lig',
                'England - Premier League',
                'Spain - La Liga',
                'Germany - Bundesliga',
                'Italy - Serie A',
                'France - Ligue 1'
            ];
            break;
        case 'basketbol':
            leagues = [
                'Turkey - BSL',
                'Turkey - TBL',
                'NBA',
                'EuroLeague',
                'Spain - ACB',
                'Italy - Lega A',
                'Greece - A1'
            ];
            break;
        case 'tenis':
            leagues = [
                'ATP Tour',
                'WTA Tour',
                'ATP Challenger',
                'ITF Men',
                'ITF Women'
            ];
            break;
        default:
            leagues = [
                'Turkey - Super Lig',
                'Turkey - 1. Lig',
                'International Leagues',
                'European Leagues'
            ];
    }
    
    // Yeni seçenekleri ekle
    leagues.forEach(function(league) {
        var option = document.createElement('option');
        option.value = league.toLowerCase().replace(/\s+/g, '-');
        option.textContent = league;
        leagueFilter.appendChild(option);
    });
}

// Diğer global fonksiyonlar
window.updateLeagueOptions = updateLeagueOptions;
window.toggleLiveMatchOdds = toggleLiveMatchOdds;
window.addLiveBet = addLiveBet;
window.showLiveMatchDetail = showLiveMatchDetail;
window.closeLiveMatchDetail = closeLiveMatchDetail;
window.loadLiveMatches = loadLiveMatches;