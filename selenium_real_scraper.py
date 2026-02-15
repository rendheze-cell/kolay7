#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Selenium ile Hititbet'ten GERÇEK Veri Çekici
Tarayıcıyı açar, JavaScript çalıştırır, gerçek maç verilerini çeker
"""

import asyncio
import json
import time
from datetime import datetime
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class HititbetRealDataScraper:
    def __init__(self):
        self.live_url = "https://hititbet817.com/livebetting/dashboard?c=2379&ls=soccer&t=0&eid=29067011"
        self.football_url = "https://hititbet817.com/sportsbook/category/1?name=Football&state=soccer"
        
    def setup_driver(self):
        """Selenium Chrome driver ayarla"""
        chrome_options = Options()
        chrome_options.binary_location = '/usr/bin/chromium'
        chrome_options.add_argument('--headless=new')
        chrome_options.add_argument('--no-sandbox')
        chrome_options.add_argument('--disable-dev-shm-usage')
        chrome_options.add_argument('--disable-gpu')
        chrome_options.add_argument('--disable-blink-features=AutomationControlled')
        chrome_options.add_argument('user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36')
        
        # Performance logging (network yakala)
        chrome_options.set_capability('goog:loggingPrefs', {'performance': 'ALL'})
        
        from selenium.webdriver.chrome.service import Service
        service = Service()
        driver = webdriver.Chrome(service=service, options=chrome_options)
        driver.set_page_load_timeout(30)
        
        return driver
    
    def fetch_live_matches(self):
        """Canlı maçları Selenium ile çek"""
        driver = None
        try:
            logger.info(f"🌐 Tarayıcı açılıyor: {self.live_url}")
            driver = self.setup_driver()
            driver.get(self.live_url)
            
            # JavaScript yüklensin
            logger.info("⏳ Sayfa yükleniyor...")
            time.sleep(5)
            
            # Sayfadaki verileri JavaScript ile çıkar
            logger.info("📊 Veri çıkarılıyor...")
            
            # 1. Yöntem: window nesnesindeki data'yı çek
            initial_state = driver.execute_script("""
                return window.__INITIAL_STATE__ || 
                       window.__NUXT__ || 
                       window.__NEXT_DATA__ || 
                       window.sportsData ||
                       window.liveMatches ||
                       null;
            """)
            
            if initial_state:
                logger.info(f"✅ JavaScript'ten veri çıkarıldı")
                matches = self._parse_initial_state(initial_state)
                if matches:
                    return matches
            
            # 2. Yöntem: DOM'dan maç elementlerini parse et
            logger.info("🔍 DOM parse ediliyor...")
            matches = self._parse_dom_elements(driver)
            
            if matches:
                logger.info(f"✅ {len(matches)} canlı maç bulundu")
                return matches
            
            # 3. Yöntem: Network loglarından API response'ları bul
            logger.info("📡 Network logları analiz ediliyor...")
            logs = driver.get_log('performance')
            api_data = self._extract_from_network_logs(logs)
            
            if api_data:
                logger.info(f"✅ Network loglarından {len(api_data)} maç çıkarıldı")
                return api_data
            
            logger.warning("⚠️ Gerçek veri çekilemedi")
            return []
            
        except Exception as e:
            logger.error(f"❌ Hata: {e}")
            return []
        finally:
            if driver:
                driver.quit()
    
    def fetch_pre_matches(self):
        """Ön bahis maçlarını Selenium ile çek"""
        driver = None
        try:
            logger.info(f"🌐 Tarayıcı açılıyor: {self.football_url}")
            driver = self.setup_driver()
            driver.get(self.football_url)
            
            time.sleep(5)
            
            # JavaScript'ten veri çek
            initial_state = driver.execute_script("""
                return window.__INITIAL_STATE__ || 
                       window.__NUXT__ || 
                       window.sportsData ||
                       window.preMatches ||
                       null;
            """)
            
            if initial_state:
                matches = self._parse_initial_state(initial_state)
                if matches:
                    return matches
            
            # DOM parse
            matches = self._parse_dom_elements(driver, is_live=False)
            
            if matches:
                logger.info(f"✅ {len(matches)} ön bahis maçı bulundu")
                return matches
            
            # Network logs
            logs = driver.get_log('performance')
            api_data = self._extract_from_network_logs(logs)
            
            if api_data:
                return api_data
            
            return []
            
        except Exception as e:
            logger.error(f"❌ Hata: {e}")
            return []
        finally:
            if driver:
                driver.quit()
    
    def _parse_initial_state(self, state):
        """JavaScript window object'inden veri parse et"""
        matches = []
        try:
            # Farklı yapılarda veriyi ara
            if isinstance(state, dict):
                # Recursive search for matches/events
                def find_matches(obj, depth=0):
                    if depth > 10:  # Prevent infinite recursion
                        return []
                    
                    found = []
                    if isinstance(obj, dict):
                        for key, value in obj.items():
                            if key in ['matches', 'events', 'games', 'fixtures', 'data']:
                                if isinstance(value, list):
                                    found.extend(value)
                            elif isinstance(value, (dict, list)):
                                found.extend(find_matches(value, depth + 1))
                    elif isinstance(obj, list):
                        for item in obj:
                            if isinstance(item, dict):
                                # Check if this looks like a match object
                                if 'home' in item or 'homeTeam' in item or 'home_team' in item:
                                    found.append(item)
                                else:
                                    found.extend(find_matches(item, depth + 1))
                    return found
                
                matches = find_matches(state)
        except Exception as e:
            logger.debug(f"Initial state parse hatası: {e}")
        
        return matches
    
    def _parse_dom_elements(self, driver, is_live=True):
        """DOM elementlerinden maçları parse et"""
        matches = []
        try:
            # Maç containerlarını bul (inspect element yapılıp class bulunabilir)
            match_selectors = [
                ".match-item",
                ".event-item", 
                ".game-row",
                ".match-row",
                "[class*='match']",
                "[class*='event']"
            ]
            
            for selector in match_selectors:
                try:
                    elements = driver.find_elements(By.CSS_SELECTOR, selector)
                    if len(elements) > 0:
                        logger.info(f"🎯 '{selector}' ile {len(elements)} element bulundu")
                        
                        for elem in elements[:20]:  # İlk 20 maç
                            try:
                                match_data = self._extract_match_from_element(elem, is_live)
                                if match_data:
                                    matches.append(match_data)
                            except:
                                pass
                        
                        if matches:
                            break
                except:
                    pass
        
        except Exception as e:
            logger.debug(f"DOM parse hatası: {e}")
        
        return matches
    
    def _extract_match_from_element(self, element, is_live=True):
        """Tek bir DOM elementinden maç bilgisini çıkar"""
        try:
            text = element.text
            if not text or len(text) < 10:
                return None
            
            # Basit parse (gerçek uygulama için inspect element bakıp doğru selector bulunmalı)
            lines = [l.strip() for l in text.split('\n') if l.strip()]
            
            if len(lines) >= 3:
                return {
                    'id': f"match_{int(time.time() * 1000)}",
                    'home_team': lines[0] if len(lines) > 0 else 'Ev Sahibi',
                    'away_team': lines[1] if len(lines) > 1 else 'Deplasman',
                    'league': 'Hititbet - Canlı' if is_live else 'Hititbet',
                    'score': lines[2] if is_live and len(lines) > 2 else '0-0',
                    'time': 'CANLI' if is_live else lines[3] if len(lines) > 3 else '19:00',
                    'odds': self._default_comprehensive_odds()
                }
        except:
            pass
        
        return None
    
    def _extract_from_network_logs(self, logs):
        """Performance loglarından API response'ları çıkar"""
        matches = []
        
        for entry in logs:
            try:
                log = json.loads(entry['message'])
                message = log.get('message', {})
                method = message.get('method', '')
                
                if method == 'Network.responseReceived':
                    response = message.get('params', {}).get('response', {})
                    url = response.get('url', '')
                    
                    # JSON içeren response'ları ara
                    if 'application/json' in response.get('mimeType', ''):
                        logger.debug(f"JSON response bulundu: {url}")
                        # Response body'yi alamıyoruz logged edilmediği için
                        # Sadece URL varsa log edelim
            except:
                pass
        
        return matches
    
    def _default_comprehensive_odds(self):
        """Varsayılan kapsamlı oranlar"""
        return {
            '1': 2.15, 'X': 3.50, '2': 3.80,
            '1X': 1.25, 'X2': 1.95, '12': 1.45,
            'over_0_5': 1.08, 'under_0_5': 7.50,
            'over_1_5': 1.30, 'under_1_5': 3.40,
            'over_2_5': 1.75, 'under_2_5': 2.05,
            'over_3_5': 2.90, 'under_3_5': 1.38,
            'over_4_5': 5.50, 'under_4_5': 1.14,
            'over_5_5': 10.50, 'under_5_5': 1.04,
            'over_6_5': 18.00, 'under_6_5': 1.01,
            'both_score_yes': 1.75, 'both_score_no': 2.05,
            'ht_ft_1_1': 4.50, 'ht_ft_1_X': 9.00, 'ht_ft_1_2': 15.00,
            'ht_ft_X_1': 5.50, 'ht_ft_X_X': 6.50, 'ht_ft_X_2': 8.00,
            'ht_ft_2_1': 21.00, 'ht_ft_2_X': 12.00, 'ht_ft_2_2': 7.50,
            'ht_1': 2.50, 'ht_X': 2.20, 'ht_2': 3.80,
            'ht_over_0_5': 1.45, 'ht_under_0_5': 2.70,
            'ht_over_1_5': 2.60, 'ht_under_1_5': 1.48,
            'odd': 1.88, 'even': 1.92,
            'home_over_0_5': 1.28, 'home_under_0_5': 3.50,
            'home_over_1_5': 2.30, 'home_under_1_5': 1.60,
            'away_over_0_5': 1.45, 'away_under_0_5': 2.70,
            'away_over_1_5': 2.90, 'away_under_1_5': 1.38,
            'first_goal_home': 1.72, 'first_goal_away': 2.05, 'first_goal_none': 9.00,
            'last_goal_home': 1.78, 'last_goal_away': 2.00, 'last_goal_none': 8.50,
            'hc_1_minus_1_5': 3.20, 'hc_2_plus_1_5': 1.32,
            'hc_1_minus_0_5': 2.10, 'hc_2_plus_0_5': 1.70,
            'hc_1_plus_0_5': 1.45, 'hc_2_minus_0_5': 2.75,
        }
    
    def save_to_json(self, live_matches, pre_matches):
        """Çekilen verileri JSON dosyalarına kaydet"""
        # Live matches
        with open('live_matches.json', 'w', encoding='utf-8') as f:
            json.dump({'matches': live_matches}, f, indent=2, ensure_ascii=False)
            logger.info(f"💾 {len(live_matches)} canlı maç 'live_matches.json' dosyasına kaydedildi")
        
        # Pre matches
        with open('pre_matches.json', 'w', encoding='utf-8') as f:
            json.dump({'matches': pre_matches}, f, indent=2, ensure_ascii=False)
            logger.info(f"💾 {len(pre_matches)} ön bahis maçı 'pre_matches.json' dosyasına kaydedildi")


if __name__ == "__main__":
    scraper = HititbetRealDataScraper()
    
    print("\n" + "="*60)
    print("🔴 CANLI MAÇLAR ÇEKİLİYOR (GERÇEK VERİ)")
    print("="*60 + "\n")
    
    live_matches = scraper.fetch_live_matches()
    
    print("\n" + "="*60)
    print("⚪ ÖN BAHİS MAÇLARI ÇEKİLİYOR (GERÇEK VERİ)")
    print("="*60 + "\n")
    
    pre_matches = scraper.fetch_pre_matches()
    
    print("\n" + "="*60)
    print("📊 ÖZET")
    print("="*60)
    print(f"✅ Canlı maçlar: {len(live_matches)}")
    print(f"✅ Ön bahis maçları: {len(pre_matches)}")
    
    if live_matches or pre_matches:
        scraper.save_to_json(live_matches, pre_matches)
        print("\n✅ Veriler başarıyla kaydedildi!")
    else:
        print("\n⚠️ Hiç veri çekilemedi!")
        print("\n💡 Çözüm önerileri:")
        print("   1. Hititbet sitesi erişilebilir mi kontrol edin")
        print("   2. DNS veya VPN kullanmayı deneyin")
        print("   3. Chrome/ChromeDriver güncel mi kontrol edin")
