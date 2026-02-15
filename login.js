// DOM elemanlarını seç
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const gsmInput = document.getElementById('gsm');

// Demo kullanıcı bilgileri (gerçek projede backend'den gelir)
const validUsers = [
    { username: 'admin', password: '123456' },
    { username: 'user', password: 'password' },
    { username: 'test', password: 'test123' }
];

// Form submit event'i
loginForm.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    const gsm = gsmInput.value.trim();
    
    // Validasyon
    if (!username) {
        showMessage('Kullanıcı adı gereklidir!', 'error');
        usernameInput.focus();
        return;
    }
    
    if (!password) {
        showMessage('Şifre gereklidir!', 'error');
        passwordInput.focus();
        return;
    }
    
    if (username.length < 3) {
        showMessage('Kullanıcı adı en az 3 karakter olmalıdır!', 'error');
        usernameInput.focus();
        return;
    }
    
    if (password.length < 6) {
        showMessage('Şifre en az 6 karakter olmalıdır!', 'error');
        passwordInput.focus();
        return;
    }
    
    // GSM validasyonu (opsiyonel ama girilmişse format kontrolü)
    if (gsm && !isValidGSM(gsm)) {
        showMessage('Geçerli bir telefon numarası giriniz! (5xxxxxxxxx)', 'error');
        gsmInput.focus();
        return;
    }
    
    // Loading durumu
    loginForm.classList.add('loading');
    
    // Giriş doğrulama simülasyonu
    setTimeout(() => {
        const isValidUser = validUsers.some(user => 
            user.username === username && user.password === password
        );
        
        loginForm.classList.remove('loading');
        
        if (isValidUser) {
            // Başarılı giriş
            showMessage('Giriş başarılı! Ana sayfaya yönlendiriliyorsunuz...', 'success');
            
            // Kullanıcı bilgilerini kaydet
            localStorage.setItem('user_logged_in', 'true');
            localStorage.setItem('username', username);
            localStorage.setItem('login_time', new Date().toISOString());
            if (gsm) {
                localStorage.setItem('user_gsm', gsm);
            }
            
            // Ana sayfaya yönlendir
            setTimeout(() => {
                window.location.href = 'main.html';
            }, 2000);
            
        } else {
            // Hatalı giriş
            showMessage('Kullanıcı adı veya şifre hatalı!', 'error');
            passwordInput.value = '';
            passwordInput.focus();
        }
    }, 1500); // Server isteği simülasyonu
});

// GSM format doğrulama
function isValidGSM(gsm) {
    // Türk telefon numarası formatları
    const gsmRegex = /^(\+90|0)?5[0-9]{9}$/;
    const cleanGsm = gsm.replace(/\s+/g, '').replace(/\D/g, '');
    
    return gsmRegex.test(cleanGsm) || /^5[0-9]{9}$/.test(cleanGsm);
}

// Mesaj gösterme fonksiyonu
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
    
    // Login box'ın başına ekle
    const loginBox = document.querySelector('.login-box');
    loginBox.insertBefore(messageDiv, loginBox.firstChild);
    
    // 5 saniye sonra mesajı kaldır
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

// Input focus efektleri
usernameInput.addEventListener('focus', function() {
    this.style.borderLeft = '4px solid #ffdd44';
});

usernameInput.addEventListener('blur', function() {
    this.style.borderLeft = 'none';
});

passwordInput.addEventListener('focus', function() {
    this.style.borderLeft = '4px solid #ffdd44';
});

passwordInput.addEventListener('blur', function() {
    this.style.borderLeft = 'none';
});

gsmInput.addEventListener('focus', function() {
    this.style.borderLeft = '4px solid #ffdd44';
});

gsmInput.addEventListener('blur', function() {
    this.style.borderLeft = 'none';
});

// GSM input formatting (otomatik format)
gsmInput.addEventListener('input', function() {
    let value = this.value.replace(/\D/g, '');
    if (value.startsWith('90')) {
        value = value.substring(2);
    }
    if (value.startsWith('0')) {
        value = value.substring(1);
    }
    if (value.length > 10) {
        value = value.substring(0, 10);
    }
    this.value = value;
});

// Enter key ile form submit
document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        loginForm.dispatchEvent(new Event('submit'));
    }
});

// Sayfa yüklendiğinde kontroller
document.addEventListener('DOMContentLoaded', function() {
    // Sözleşme kabul edilmiş mi kontrol et
    const agreementAccepted = localStorage.getItem('agreement_accepted');
    
    if (agreementAccepted !== 'true') {
        showMessage('Önce sözleşmeyi kabul etmeniz gerekiyor!', 'error');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 3000);
        return;
    }
    
    // Zaten giriş yapılmış mı kontrol et
    const userLoggedIn = localStorage.getItem('user_logged_in');
    if (userLoggedIn === 'true') {
        showMessage('Zaten giriş yapmışsınız. Ana sayfaya yönlendiriliyorsunuz...', 'success');
        setTimeout(() => {
            window.location.href = 'main.html';
        }, 2000);
    }
    
    // Username input'una focus
    usernameInput.focus();
});

// Demo kullanıcı bilgilerini gösterme (geliştırme amaçlı)
console.log('Demo Kullanıcı Bilgileri:');
console.log('admin / 123456');
console.log('user / password');
console.log('test / test123');