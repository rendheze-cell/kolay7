#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Otomatik Maç Güncelleyici
Her 1 dakikada bir maçları günceller
"""

import time
import os
import sys
from datetime import datetime
from live_scraper import LiveBettingScraper

def update_matches():
    """Maçları güncelle"""
    try:
        print(f"\n{'='*60}")
        print(f"🔄 Güncelleme başladı: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"{'='*60}")
        
        scraper = LiveBettingScraper()
        result = scraper.run()
        
        print(f"{'='*60}")
        print(f"✅ Güncelleme tamamlandı!")
        print(f"   Canlı: {len(result['live'])} maç")
        print(f"   Ön Bahis: {len(result['pre'])} maç")
        print(f"{'='*60}\n")
        
        return True
    except Exception as e:
        print(f"❌ Güncelleme hatası: {e}")
        return False

def main():
    """Ana döngü"""
    print("🚀 Otomatik Maç Güncelleyici Başlatılıyor...")
    print("⏰ Güncelleme Aralığı: Her 1 dakika")
    print("🛑 Durdurmak için: Ctrl+C")
    print()
    
    # İlk güncellemeyi hemen yap
    update_matches()
    
    # Sürekli döngü - her 60 saniyede bir güncelle
    try:
        while True:
            # 60 saniye bekle
            time.sleep(60)
            
            # Güncelle
            update_matches()
            
    except KeyboardInterrupt:
        print("\n")
        print("🛑 Otomatik güncelleyici durduruldu.")
        print("Görüşmek üzere!")
        sys.exit(0)

if __name__ == "__main__":
    # Scriptin çalıştırıldığı dizine git
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    main()
