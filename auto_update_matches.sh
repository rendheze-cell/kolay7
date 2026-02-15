#!/bin/bash
# Canlı maçları otomatik günceller

echo "🔄 Canlı maçlar güncelleniyor..."

while true; do
    cd /root/Trust40
    python3 live_scraper.py
    echo "✅ Güncelleme tamamlandı - $(date)"
    echo "⏳ 30 saniye bekleniyor..."
    sleep 30
done
