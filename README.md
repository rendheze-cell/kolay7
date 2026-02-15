# kolay724 - Bahis Sistemi (WebSocket + Hititbet Entegrasyonu)

## 🎯 Proje Özeti

**kolay724** bahis istatistiki takip sistemi, şimdi gerçek Hititbet API'sinden veri çekerek canlı maç sonuçları, oranları ve bahis seçeneklerini göstermektedir.

### ✨ Yeni Özellikler

#### 1️⃣ **WebSocket Entegrasyonu**
- ✅ Gerçek Hititbet API'sinden veri çekimi
- ✅ Otomatik veri güncellemesi (15 saniyede bir)
- ✅ WebSocket & HTTP API sunucusu
- ✅ Demo veri fallback (bağlantı koptuğunda)

#### 2️⃣ **Geliştirilmiş Oran Animasyonları**
- 🟢 **Yeşil Flash**: Oran yükseldiğinde (artışı gösteren)
  - Gradient: `linear-gradient(135deg, #81c784 0%, #66bb6a 100%)`
  - Glow effect: `box-shadow: 0 0 15px rgba(76, 175, 80, 0.8)`
  - Scale animation: `1.05 → 1.08 → 1.00`
  - Süre: 0.8 saniye

- 🔴 **Kırmızı Flash**: Oran düştüğünde (düşüşü gösteren)
  - Gradient: `linear-gradient(135deg, #ef5350 0%, #e53935 100%)`
  - Glow effect: `box-shadow: 0 0 15px rgba(244, 67, 54, 0.8)`
  - Scale animation: `1.05 → 1.08 → 1.00`
  - Süre: 0.8 saniye

#### 3️⃣ **Genişletilmiş Bahis Seçenekleri**

Canlı maçlar için "Tüm Oranları Gör"'de artık şu kategoriler görülüyor:

| Kategori | Seçenekler | Örnek |
|----------|-----------|-------|
| **Maç Sonucu** | 1, X, 2 | 1.65, 3.20, 4.50 |
| **Çift Şans** | 1X, X2, 1 veya 2 | - |
| **Toplam Gol** | Alt/Üst 0.5, 1.5, 2.5, 3.5, 4.5, 5.5 | - |
| **Her İki Takım** | Her İkisi Gol, Birisi Gol Yok | - |
| **Çift Oranlar** | Ev Sahibi Çift, Deplasman Çift | - |
| **İlk/Son Gol** | İlk Gol - Ev/Deplasman, Son Gol | - |
| **1. Yarı** | 1Y: 1, X, 2 + Alt/Üst | - |
| **Doğru Skor** | 0-0, 1-0, 1-1, 2-1, 2-2, 3-1, vb. | - |
| **Diğer Seçenekler** | Hititbet'ten gelen tüm diğer oranlar | 15+ farklı seçenek |

---

## 🚀 Başlangıç

### Gerekli Paketler
```bash
pip install websockets httpx beautifulsoup4
```

### Otomatik Başlatma
```bash
# Script'i çalıştırılabilir yap
chmod +x start.sh

# Sistem başlat
./start.sh
```

### Manuel Başlatma

**Terminal 1 - WebSocket Sunucusu:**
```bash
python ws_data_server.py
# Lokal: http://localhost:8000
```

**Terminal 2 - ngrok Tunnel (opsiyonel):**
```bash
ngrok http 8000
# Publik erişim sağlar
```

---

## 📊 Veri Akışı

```
Hititbet API (hititbet817.com)
        ↓
hititbet_websocket_scraper.py (async data fetch)
        ↓
ws_data_server.py (HTTP API + WebSocket)
        ↓
main.html + main-script.js (Frontend)
        ↓
Tarayıcı (Kullanıcı)
```

### API Endpoints

| Endpoint | Metod | Açıklama |
|----------|-------|----------|
| `/` | GET | Ana sayfa (HTML) |
| `/api/health` | GET | Sunucu durumu |
| `/api/live-matches` | GET | Canlı maçlar |
| `/api/pre-matches` | GET | Pre-match maçlar |
| `/api/all-matches` | GET | Tüm maçlar |

**Örnek Response:**
```json
{
  "status": "success",
  "live_matches": [
    {
      "id": "live_1",
      "home_team": "Fenerbahçe",
      "away_team": "Galatasaray",
      "league": "Süper Lig - Canlı",
      "score": "2-1",
      "time": "45'",
      "odds": {
        "1": 1.65,
        "X": 4.20,
        "2": 5.50,
        "Alt 2.5": 1.85,
        "Üst 2.5": 1.92,
        "İkisi de Gol": 1.75,
        "1. Gol": 1.60,
        "2. Gol": 1.70,
        ...
      }
    }
  ],
  "pre_matches": [...],
  "timestamp": "2026-02-11T12:52:00.000000"
}
```

---

## 🔌 WebSocket Yapılandırması

Sunucu otomatik olarak:
1. **Hititbet API**'sine bağlanır
2. Canlı maçları 15 saniyede bir günceller
3. Oran değişikliklerini algılar
4. İstemcilere animasyonlu güncellemeler gönderir

**Fallback:** Bağlantı kopmuşsa JSON dosyalarından demo veri kullanılır.

---

## 🎨 Frontend Özellikleri

### Canlı Maçlar Sayfası
- 🌟 Favori maçları ekle/çıkar
- 🔍 Maç ara
- ⏰ Canlı skor ve zaman
- 💚 Oran animasyonları (yeşil/kırmızı)
- 📊 Tüm bahis seçeneklerini gör

### Pre-Match Maçlar Sayfası
- 📅 Tarih & saat filtreme
- 🏆 Lig seçimi
- 📊 Tablo görünümü (8 bahis seçeneği)
- 🔗 Detay modalına link

### Kupol Yönetimi
- ➕ Maç ve oran ekle
- ✏️ Tutar düzenle
- 🗑️ Bahis sil
- 📊 Toplam oran & kazanç hesabı

---

## 🌐 Publik Erişim (ngrok)

### Mevcut ngrok Linki
```
URL: https://4e9d-161-156-165-80.ngrok-free.app
```

**Notlar:**
- Ücretsiz ngrok linki 2 saat sonra sona erebilir
- Yeni linki almak için sunucuyu yeniden başlatabilirsiniz
- Subdomain kullanabilirsiniz: `--subdomain=kolay724`

---

## 📁 Dosya Yapısı

```
.
├── main.html                    # Ana sayfa (HTML)
├── new-main-styles.css          # Stil dosyası
├── main-script.js               # Ana JavaScript
├── ws_data_server.py            # WebSocket + HTTP Sunucusu
├── hititbet_websocket_scraper.py # Hititbet API Scraper
├── start.sh                     # Otomatik başlatıcı script
├── starter.py                   # Python başlatıcı (alt)
├── live_matches.json            # Demo canlı maçlar (fallback)
├── pre_matches.json             # Demo pre-match maçlar (fallback)
└── README.md                    # Bu dosya
```

---

## 🔧 Gelişmiş Yapılandırma

### Hititbet Scraper'ı Özelleştir

[hititbet_websocket_scraper.py](hititbet_websocket_scraper.py) dosyasında:

```python
# Tarih aralığını değiştir (satır 51-52)
self.base_url = "https://hititbet817.com"  # veya hititbet816.com

# API güncelleme sıklığını değiştir (satır 302)
await asyncio.sleep(15)  # 15 saniyeden 30'a çıkar
```

### WebSocket Sunucusunu Özelleştir

[ws_data_server.py](ws_data_server.py) dosyasında:

```python
# HTTP portu değiştir (satır 278)
server = HTTPServer(('0.0.0.0', 8000), DataHTTPHandler)

# WebSocket portu değiştir (satır 273)
ws_server = await websockets.serve(websocket_handler, 'localhost', 8765)
```

---

## 🐛 Sorun Giderme

### "Hititbet'ten veri çekemiyor" hatası
```
→ Hititbet site adresi değişmiş olabilir
→ demo_data fallback'e geçer
→ JSON dosyalarından veri gösterir
```

**Çözüm:** Hititbet adresini güncelleyin (hititbet817 vs 816)

### "ngrok bağlantısı kesildi"
```bash
# ngrok'u yeniden başlat
pkill -f ngrok
ngrok http 8000
```

### "Port zaten kullanımda" hatası
```bash
# Port'u değiştir
ngrok http 8001
# ve ws_data_server.py'deki portu da değiştir
```

---

## 📌 Planlanan Özellikler

- [ ] Gerçek Hititbet WebSocket'ine doğrudan bağlan (header auth ile)
- [ ] Mobil responsive tasarım iyileştirmesi
- [ ] Gerçek casino bahisleri entegrasyonu
- [ ] Kullanıcı ve bayı yönetim paneli
- [ ] Kupon geçmişi ve istatistikler
- [ ] Push notifications (maç başlama, gol atma)
- [ ] Multi-language support (EN, FR, DE)

---

## 📝 Notlar

- Sistem **demo veri** ve **real Hititbet API** verilerini tarafından çalışabilir
- Animasyonlar **tarayıcı performansına** bağlıdır
- Büyük veri setleri için veritabanı entegrasyonu önerilir
- Güvenlik için ngrok auth veya kendi domain'ı kullan

---

## 📞 Destek

Herhangi bir soru veya hata için lütfen log dosyalarını kontrol edin:
- `server.log` - WebSocket sunucusu logs
- `ngrok.log` - ngrok tunnel logs

---

**Geliştirici:** kolay724 Bahis Sistemi Takımı  
**Tarih:** 11.02.2026  
**Sürüm:** 2.0 (WebSocket + Hititbet Entegrasyonu)
