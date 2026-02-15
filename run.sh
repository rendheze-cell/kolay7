#!/bin/bash
# kolay724 - Sistem Kontrolü ve Başlatma Scripti

echo "
╔════════════════════════════════════════════════════════╗
║     kolay724 Bahis Sistemi - Sistem Kontrolü          ║
╚════════════════════════════════════════════════════════╝
"

# Renk tanımları
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

cd "$(dirname "$0")" || exit 1

# 1. Python ortamını kontrol et
echo -e "${BLUE}[1]${NC} Python ortamı kontrol ediliyor..."
if [ ! -d ".venv" ]; then
    echo -e "${YELLOW}    Sanal ortam oluşturuluyor...${NC}"
    python3 -m venv .venv
fi
source .venv/bin/activate

# 2. Paketleri kur
echo -e "${BLUE}[2]${NC} Gerekli paketler kontrol ediliyor..."
pip install -q websockets httpx beautifulsoup4 2>/dev/null

# 3. Eski process'leri kapat
echo -e "${BLUE}[3]${NC} Eski process'ler kapatılıyor..."
pkill -f "ws_data_server.py" 2>/dev/null || true
sleep 1

# 4. Yeni sunucuyu başlat
echo -e "${BLUE}[4]${NC} Sunucu başlatılıyor..."
python ws_data_server.py > server.log 2>&1 &
SERVER_PID=$!

# 5. Sunucunun başlatılmasını bekle
sleep 3

# 6. Health check yap
echo -e "${BLUE}[5]${NC} Sunucu sağlığı kontrol ediliyor..."
HEALTH=$(curl -s http://localhost:8000/api/health 2>/dev/null)

if echo "$HEALTH" | grep -q '"status": "healthy"'; then
    echo -e "${GREEN}    ✓ Sunucu sağlıklı${NC}"
    LIVE=$(echo "$HEALTH" | grep -o '"live_matches_count": [0-9]*' | grep -o '[0-9]*')
    PRE=$(echo "$HEALTH" | grep -o '"pre_matches_count": [0-9]*' | grep -o '[0-9]*')
    echo -e "${GREEN}    ✓ Canlı Maçlar: ${LIVE}${NC}"
    echo -e "${GREEN}    ✓ Pre-Match: ${PRE}${NC}"
else
    echo -e "${RED}    ✗ Sunucu başlatılamadı${NC}"
    tail -20 server.log
    exit 1
fi

# 7. HTML dosyası test
echo -e "${BLUE}[6]${NC} Ana sayfa testi yapılıyor..."
if curl -s http://localhost:8000/ | grep -q "kolay724"; then
    echo -e "${GREEN}    ✓ Ana sayfa serve ediliyor${NC}"
else
    echo -e "${RED}    ✗ Ana sayfa yüklenemedi${NC}"
fi

# 8. Sistem özeti
echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Sistem başarıyla başlatıldı!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${BLUE}Erişim Adresleri:${NC}"
echo -e "  🖥️  Lokal         →  ${GREEN}http://localhost:8000${NC}"
echo -e "  📊 API Health   →  ${GREEN}http://localhost:8000/api/health${NC}"
echo -e "  📂 Tüm Maçlar   →  ${GREEN}http://localhost:8000/api/all-matches${NC}"
echo ""
echo -e "${YELLOW}Sunucu PID: ${SERVER_PID}${NC}"
echo -e "${YELLOW}Log Dosyası: ${PWD}/server.log${NC}"
echo ""

# ngrok sorgusu
read -p "$(echo -e ${YELLOW}'ngrok tunnel başlatılsın mı? (e/h): '${NC})" -r NGROK_CHOICE

if [[ "$NGROK_CHOICE" =~ ^[eE]$ ]] || [[ "$NGROK_CHOICE" == "evet" ]]; then
    if command -v ngrok &> /dev/null; then
        echo "ngrok başlatılıyor..."
        ngrok http 8000 > /dev/null 2>&1 &
        NGROK_PID=$!
        sleep 4
        
        # ngrok URL'sini al
        NGROK_URL=$(curl -s http://127.0.0.1:4040/api/tunnels 2>/dev/null | grep -o '"public_url":"[^"]*' | cut -d'"' -f4)
        
        if [ -n "$NGROK_URL" ]; then
            echo -e "${GREEN}✓ ngrok başlatıldı${NC}"
            echo -e "  🌐 Publik URL   →  ${GREEN}${NGROK_URL}${NC}"
        else
            echo -e "${RED}✗ ngrok URL alınamadı${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  ngrok kurulu değil (https://ngrok.com/download)${NC}"
    fi
fi

echo ""
echo -e "${YELLOW}Çıkmak için: CTRL+C${NC}"
echo ""

# Sunucuyu aktif tut
wait $SERVER_PID
