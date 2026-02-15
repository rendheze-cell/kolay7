#!/bin/bash
# kolay724 - Otomatik Başlatıcı Script

set -e

cd "$(dirname "$0")"

echo "╔═════════════════════════════════════════════════╗"
echo "║   kolay724 - Bahis Sistemi Otomatik Başlatıcı  ║"
echo "╚═════════════════════════════════════════════════╝"
echo ""

# Renk tanımları
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Python ortamını kontrol et
echo -e "${BLUE}[*]${NC} Python ortamı kontrol ediliyor..."

if [ ! -d ".venv" ]; then
    echo -e "${YELLOW}[!]${NC} Sanal ortam bulunamadı, oluşturuluyor..."
    python3 -m venv .venv
fi

# Sanal ortamı aktive et
source .venv/bin/activate

echo -e "${BLUE}[*]${NC} Gerekli paketler kontrol ediliyor..."
pip install -q websockets httpx beautifulsoup4

# WebSocket Sunucusunu başlat
echo ""
echo -e "${BLUE}[*]${NC} WebSocket ve HTTP Sunucusu başlatılıyor..."
python ws_data_server.py > server.log 2>&1 &
WS_PID=$!
sleep 3

# API Health Check
echo -e "${BLUE}[*]${NC} API kontrolü yapılıyor..."
if curl -s http://localhost:8000/api/health | grep -q '"status": "healthy"'; then
    echo -e "${GREEN}[✓]${NC} API sağlıklı çalışıyor"
else
    echo -e "${RED}[✗]${NC} API başlatılamadı"
    kill $WS_PID 2>/dev/null || true
    exit 1
fi

# ngrok Tunnel
echo ""
echo -e "${YELLOW}[?]${NC} ngrok tunnel başlatılsın mı? (e/h): "
read -r use_ngrok

if [ "$use_ngrok" = "e" ] || [ "$use_ngrok" = "evet" ]; then
    if command -v ngrok &> /dev/null; then
        echo -e "${BLUE}[*]${NC} ngrok tunnel başlatılıyor..."
        ngrok http 8000 > ngrok.log 2>&1 &
        NGROK_PID=$!
        sleep 5
        
        # ngrok URL'sini al
        NGROK_URL=$(curl -s http://127.0.0.1:4040/api/tunnels 2>/dev/null | grep -o '"public_url":"[^"]*' | cut -d'"' -f4)
        
        if [ -n "$NGROK_URL" ]; then
            echo -e "${GREEN}[✓]${NC} ngrok başlatıldı"
            echo -e "${BLUE}[*]${NC} Publik URL: ${GREEN}${NGROK_URL}${NC}"
        else
            echo -e "${YELLOW}[!]${NC} ngrok URL alınamadı"
        fi
    else
        echo -e "${RED}[✗]${NC} ngrok kurulu değil"
    fi
fi

# Başarılı başlangıç
echo ""
echo "╔═════════════════════════════════════════════════╗"
echo -e "║  ${GREEN}✓ Sistem başarıyla başlatıldı${NC}              ║"
echo "╚═════════════════════════════════════════════════╝"
echo ""
echo -e "${BLUE}Erişim:${NC}"
echo -e "  🖥️  Lokal  : ${GREEN}http://localhost:8000${NC}"
if [ -n "$NGROK_URL" ]; then
    echo -e "  🌐 Publik : ${GREEN}${NGROK_URL}${NC}"
fi
echo ""
echo -e "${YELLOW}Çıkmak için: ${NC}CTRL+C"
echo ""

# Sunucuları aktif tut
wait $WS_PID

# Temizlik
trap "kill $WS_PID $NGROK_PID 2>/dev/null || true; echo ''; echo -e '${YELLOW}[!]${NC} Sistem kapatıldı'; exit 0" SIGINT SIGTERM

while true; do
    sleep 1
done
