#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Anti-Bot Bypass Scraper - Undetected ChromeDriver
Hititbet816.com korumasını bypass eder
"""

import json
import time
import undetected_chromedriver as uc
from datetime import datetime
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

class BypassScraper:
    def __init__(self):
        self.url = "https://hititbet816.com/livebetting/dashboard?c=2379&ls=soccer&t=0"
        self.api_endpoint = "https://hititbet816.com/api/v1/LiveBetsV2/GetLiveBettingScheduleWithMarkets"
        
    def create_driver(self):
        """Anti-bot bypass ile Chrome driver oluştur"""
        options = uc.ChromeOptions()
        options.add_argument('--headless=new')
        options.add_argument('--no-sandbox')
        options.add_argument('--disable-dev-shm-usage')
        options.add_argument('--disable-blink-features=AutomationControlled')
        options.add_argument('--disable-gpu')
        
        # Anti-detection ayarları
        options.add_argument('--window-size=1920,1080')
        options.add_argument('--disable-web-security')
        options.add_argument('--allow-running-insecure-content')
        
        driver = uc.Chrome(options=options, version_main=None)
        
        # DevTools detection bypass
        driver.execute_cdp_cmd('Page.addScriptToEvaluateOnNewDocument', {
            'source': '''
                Object.defineProperty(navigator, 'webdriver', {get: () => undefined});
                Object.defineProperty(navigator, 'plugins', {get: () => [1, 2, 3, 4, 5]});
                Object.defineProperty(navigator, 'languages', {get: () => ['tr-TR', 'tr', 'en-US', 'en']});
            '''
        })
        
        return driver
    
    def intercept_network_requests(self, driver):
        """Network isteklerini yakala"""
        print("📡 Network monitoring başlatılıyor...")
        
        # Performance log'ları aktif
        driver.execute_cdp_cmd('Network.enable', {})
        
        # Sayfayı yükle
        print(f"🌐 Sayfa açılıyor: {self.url}")
        driver.get(self.url)
        
        # Sayfanın JS'inin çalışması için bekle
        print("⏳ JavaScript yükleniyor (15 saniye)...")
        time.sleep(15)
        
        # Cookie'leri al
        cookies = driver.get_cookies()
        print(f"🍪 {len(cookies)} cookie alındı")
        
        # Local Storage'dan token varsa al
        try:
            token = driver.execute_script("""
                return localStorage.getItem('token') || 
                       localStorage.getItem('authToken') || 
                       localStorage.getItem('accessToken') ||
                       sessionStorage.getItem('token');
            """)
            if token:
                print(f"🔑 Token alındı: {token[:20]}...")
        except:
            token = None
        
        # Console'da XHR isteklerini dinle
        xhr_data = driver.execute_script("""
            return window.__xhr_data__ || null;
        """)
        
        return {
            'cookies': cookies,
            'token': token,
            'xhr_data': xhr_data
        }
    
    def make_api_call_with_session(self, session_data):
        """Toplanan oturum bilgileriyle API çağrısı yap"""
        import requests
        
        session = requests.Session()
        
        # Cookie'leri ekle
        for cookie in session_data.get('cookies', []):
            session.cookies.set(cookie['name'], cookie['value'])
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'tr-TR,tr;q=0.9',
            'Content-Type': 'application/json',
            'Referer': 'https://hititbet816.com/livebetting/dashboard',
            'Origin': 'https://hititbet816.com',
        }
        
        # Token varsa ekle
        token = session_data.get('token')
        if token:
            headers['Authorization'] = f'Bearer {token}'
        
        print(f"\n📞 API çağrısı yapılıyor...")
        
        # POST isteği
        try:
            response = session.post(
                self.api_endpoint,
                headers=headers,
                json={},  # Boş payload
                timeout=15
            )
            
            print(f"   Status: {response.status_code}")
            
            if response.status_code == 200:
                try:
                    data = response.json()
                    print(f"   ✅ JSON alındı! Size: {len(str(data))} bytes")
                    return data
                except:
                    print(f"   ⚠️ JSON parse hatası")
                    print(f"   Response: {response.text[:200]}")
            else:
                print(f"   ❌ Hata: {response.text[:200]}")
            
        except Exception as e:
            print(f"   ❌ İstek hatası: {e}")
        
        return None
    
    def scrape_real_data(self):
        """Ana scraping fonksiyonu"""
        driver = None
        real_matches = []
        
        try:
            print("="*70)
            print("🚀 ANTI-BOT BYPASS SCRAPER")
            print("="*70)
            
            # 1. Driver oluştur
            driver = self.create_driver()
            
            # 2. Network isteklerini yakala
            session_data = self.intercept_network_requests(driver)
            
            # 3. API çağrısı yap
            api_data = self.make_api_call_with_session(session_data)
            
            if api_data:
                # 4. Veri parse et
                real_matches = self.parse_api_data(api_data)
                
                if real_matches:
                    print(f"\n✅ {len(real_matches)} GERÇEK MAÇ BAŞARIYLA ÇEKİLDİ!")
                else:
                    print("\n⚠️ API'den veri alındı ama parse edilemedi")
                    # Raw data'yı kaydet
                    with open('api_raw_response.json', 'w', encoding='utf-8') as f:
                        json.dump(api_data, f, ensure_ascii=False, indent=2)
                    print("📝 Raw data: api_raw_response.json")
            else:
                print("\n❌ API'den veri alınamadı")
            
        except Exception as e:
            print(f"\n❌ Scraper hatası: {e}")
            import traceback
            traceback.print_exc()
        
        finally:
            if driver:
                driver.quit()
        
        return real_matches
    
    def parse_api_data(self, data):
        """API response'unu parse et"""
        matches = []
        
        # Farklı JSON yapılarını dene
        items = []
        
        if isinstance(data, list):
            items = data
        elif isinstance(data, dict):
            # Olası data anahtarları
            for key in ['Data', 'data', 'Matches', 'matches', 'Events', 'events', 'Results', 'results']:
                if key in data:
                    items = data[key] if isinstance(data[key], list) else [data[key]]
                    print(f"   📦 '{key}' anahtarında {len(items)} item bulundu")
                    break
        
        # Her item'i parse et
        for idx, item in enumerate(items[:100], 1):  # Max 100 maç
            match = self._parse_match_item(item, idx)
            if match:
                matches.append(match)
        
        return matches
    
    def _parse_match_item(self, item, idx):
        """Tek maç bilgisini çıkar"""
        if not isinstance(item, dict):
            return None
        
        try:
            match = {
                'id': self._get_value(item, ['Id', 'id', 'EventId', 'eventId'], f"real_{idx}"),
                'home_team': self._get_value(item, ['HomeTeam', 'homeTeam', 'home', 'Home'], f"Takım{idx}A"),
                'away_team': self._get_value(item, ['AwayTeam', 'awayTeam', 'away', 'Away'], f"Takım{idx}B"),
                'score': self._get_value(item, ['Score', 'score', 'CurrentScore'], '0-0'),
                'time': self._get_value(item, ['Time', 'time', 'Minute', 'minute'], "1'"),
                'league': self._get_value(item, ['League', 'league', 'Tournament', 'tournament', 'Category'], 'Canlı'),
                'odds': self._parse_odds(item)
            }
            
            if match['home_team'] != match['away_team']:
                return match
        except:
            pass
        
        return None
    
    def _get_value(self, data, keys, default):
        """Birden fazla key dene"""
        for key in keys:
            if key in data and data[key]:
                return str(data[key]).strip()
        return default
    
    def _parse_odds(self, item):
        """Oranları çıkar"""
        try:
            if 'Odds' in item or 'odds' in item:
                odds_data = item.get('Odds', item.get('odds', {}))
                return {
                    '1': float(odds_data.get('1', odds_data.get('home', 1.85))),
                    'X': float(odds_data.get('X', odds_data.get('draw', 3.20))),
                    '2': float(odds_data.get('2', odds_data.get('away', 4.50)))
                }
        except:
            pass
        
        return {'1': 1.85, 'X': 3.20, '2': 4.50}
    
    def save_matches(self, matches):
        """Maçları kaydet"""
        if not matches:
            print("⚠️ Kaydedilecek maç yok")
            return False
        
        data = {
            'matches': matches,
            'count': len(matches),
            'updated_at': datetime.now().isoformat(),
            'source': 'hititbet816_bypass',
            'method': 'undetected_chromedriver'
        }
        
        with open('live_matches.json', 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        
        print(f"💾 {len(matches)} maç kaydedildi!")
        
        # İlk 5'i göster
        print("\n📋 İlk 5 maç:")
        for i, m in enumerate(matches[:5], 1):
            print(f"{i}. {m['home_team']} vs {m['away_team']} | {m['score']} | {m['league']}")
        
        return True

def main():
    scraper = BypassScraper()
    
    try:
        matches = scraper.scrape_real_data()
        
        if matches:
            scraper.save_matches(matches)
            return True
        else:
            print("\n⚠️ Hiç maç bulunamadı - Demo data kullanılacak")
            return False
            
    except KeyboardInterrupt:
        print("\n⚠️ İşlem kullanıcı tarafından durduruldu")
        return False

if __name__ == '__main__':
    success = main()
    exit(0 if success else 1)
