// DOM elemanlarını seç
const acceptBtn = document.getElementById('acceptBtn');
const rejectBtn = document.getElementById('rejectBtn');

// Kabul butonu click event'i
acceptBtn.addEventListener('click', function() {
    // Cookie'ye onay bilgisini kaydet
    localStorage.setItem('agreement_accepted', 'true');
    localStorage.setItem('agreement_date', new Date().toISOString());
    
    // Başarı mesajı göster
    showMessage('Sözleşme kabul edildi! Ana sayfaya yönlendiriliyorsunuz...', 'success');
    
    // 2 saniye sonra giriş sayfasına yönlendir
    setTimeout(() => {
        // Giriş sayfasına yönlendir
        window.location.href = 'login.html';
    }, 2000);
});

// Red butonu click event'i
rejectBtn.addEventListener('click', function() {
    // Uyarı mesajı göster
    showMessage('Sözleşmeyi kabul etmeden siteye giriş yapamazsınız!', 'error');
    
    // 3 saniye sonra sayfayı kapat veya geri yönlendir
    setTimeout(() => {
        if (confirm('Siteyi kapatmak istiyor musunuz?')) {
            window.close();
        }
    }, 3000);
});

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
    
    // Mesaj stilini ekle
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 15px 25px;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        z-index: 1000;
        opacity: 0;
        transition: opacity 0.3s ease;
        ${type === 'success' ? 'background: #4CAF50;' : 'background: #f44336;'}
    `;
    
    // Sayfaya ekle
    document.body.appendChild(messageDiv);
    
    // Animasyon için timeout
    setTimeout(() => {
        messageDiv.style.opacity = '1';
    }, 100);
    
    // 5 saniye sonra mesajı kaldır
    setTimeout(() => {
        messageDiv.style.opacity = '0';
        setTimeout(() => {
            messageDiv.remove();
        }, 300);
    }, 5000);
}

// Sayfa yüklendiğinde önceden kabul edilmiş mi kontrol et
document.addEventListener('DOMContentLoaded', function() {
    const previousAgreement = localStorage.getItem('agreement_accepted');
    
    if (previousAgreement === 'true') {
        // Eğer daha önce kabul edilmişse, bilgi ver ve ana sayfaya yönlendir
        showMessage('Sözleşme daha önce kabul edilmiş. Giriş sayfasına yönlendiriliyorsunuz...', 'success');
        
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
    }
});

// Klavye kısayolları
document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' || e.key === ' ') {
        acceptBtn.click();
    } else if (e.key === 'Escape') {
        rejectBtn.click();
    }
});