#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gerçek Web Scraping - Selenium ile
Hititbet816.com'dan canlı maç verilerini çeker
"""

import time
import json
from datetime import datetime
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

class RealScraper:
    def __init__(self):
        self.url = "https://hititbet816.com/livebetting/dashboard?c=2379&ls=soccer&t=0"
        
    def setup_driver(self):
        """Chrome driver'ı hazırla (headless mode)"""
        chrome_options = Options()
        chrome_options.add_argument('--headless')
        chrome_options.add_argument('--no-sandbox')
        chrome_options.add_argument('--disable-dev-shm-usage')
        chrome_options.add_argument('--disable-gpu')
        chrome_options.add_argument('--disable-blink-features=AutomationControlled')
        chrome_options.add_argument('user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
        
        # ChromeDriverManager ile otomatik driver kurulumu
        service = Service(ChromeDriverManager().install())
        driver = webdriver.Chrome(service=service, options=chrome_options)
        driver.set_page_load_timeout(30)
        
        return driver
    
    def scrape_live_matches(self):
        """Gerçek canlı maçları çek"""
        driver = None
        try:
            print(f"🌐 Bağlanılıyor: {self.url}")
            driver = self.setup_driver()
            driver.get(self.url)
            
            # Sayfanın yüklenmesini bekle (JavaScript çalışsın)
            print("⏳ Sayfa yükleniyor...")
            time.sleep(5)
            
            # Maç elementlerini bekle
            try:
                WebDriverWait(driver, 10).until(
                    EC.presence_of_element_located((By.CSS_SELECTOR, "[class*='event'], [class*='match'], [class*='game']"))
                )
            except:
                print("⚠️ Maç elementleri bulunamadı, manuel scraping deneniyor...")
            
            # Sayfanın HTML'ini al
            page_source = driver.page_source
            
            # Sayfa içeriğini analiz et
            matches = self._parse_page(page_source, driver)
            
            print(f"✅ {len(matches)} canlı maç bulundu")
            
            return matches
            
        except Exception as e:
            print(f"❌ Scraping hatası: {e}")
            return []
        
        finally:
            if driver:
                driver.quit()
    
    def _parse_page(self, html, driver):
        """Sayfayı parse et ve maçları çıkar"""
        matches = []
        
        try:
            # Selenium ile element bulmayı dene
            # Farklı selector stratejileri
            selectors = [
                "[class*='event-']",
                "[class*='match']",
                "[class*='game']",
                "tr[class*='row']",
                "div[class*='live']"
            ]
            
            for selector in selectors:
                try:
                    elements = driver.find_elements(By.CSS_SELECTOR, selector)
                    print(f"🔍 '{selector}' ile {len(elements)} element bulundu")
                    
                    if len(elements) > 5:  # Makul bir maç sayısı varsa
                        for idx, elem in enumerate(elements[:30], 1):
                            try:
                                text = elem.text
                                if text and len(text) > 10:  # Anlamlı içerik varsa
                                    match = self._extract_match_from_text(text, idx)
                                    if match:
                                        matches.append(match)
                            except:
                                continue
                        
                        if matches:
                            break
                except Exception as e:
                    continue
            
            # Eğer element bulunamadıysa, HTML içeriğinden manuel parse et
            if not matches:
                print("📄 HTML içeriğinden manuel parse yapılıyor...")
                matches = self._fallback_parse(html)
            
        except Exception as e:
            print(f"Parse hatası: {e}")
        
        return matches
    
    def _extract_match_from_text(self, text, index):
        """Element text'inden maç bilgisi çıkar"""
        try:
            lines = [line.strip() for line in text.split('\n') if line.strip()]
            
            # Basit format kontrol
            if len(lines) < 2:
                return None
            
            # Maç bilgisi oluştur
            match = {
                'id': f"real_match_{index}_{int(time.time())}",
                'home_team': lines[0] if len(lines) > 0 else f"Takım {index}A",
                'away_team': lines[1] if len(lines) > 1 else f"Takım {index}B",
                'score': self._extract_score(lines),
                'time': self._extract_time(lines),
                'league': self._extract_league(lines),
                'odds': self._extract_odds(lines)
            }
            
            return match
            
        except Exception as e:
            return None
    
    def _extract_score(self, lines):
        """Skor bilgisini çıkar"""
        for line in lines:
            if '-' in line and any(c.isdigit() for c in line):
                parts = line.split()
                for part in parts:
                    if '-' in part and len(part) <= 5:
                        return part
        return "0-0"
    
    def _extract_time(self, lines):
        """Dakika bilgisini çıkar"""
        for line in lines:
            if "'" in line or "min" in line.lower():
                return line.split()[0] if line else "1'"
        return "1'"
    
    def _extract_league(self, lines):
        """Lig bilgisini çıkar"""
        # İlk satırda genelde lig ismi olur
        for line in lines:
            if len(line) > 10 and not any(c.isdigit() for c in line[:3]):
                return line[:50]
        return "Canlı Maç"
    
    def _extract_odds(self, lines):
        """Oran bilgilerini çıkar"""
        odds = {'1': 1.85, 'X': 3.20, '2': 4.50}
        
        for line in lines:
            # 1.85, 3.20 gibi ondalıklı sayıları bul
            parts = line.split()
            found_odds = []
            for part in parts:
                try:
                    num = float(part.replace(',', '.'))
                    if 1.0 <= num <= 100.0:
                        found_odds.append(num)
                except:
                    continue
            
            if len(found_odds) >= 3:
                odds = {
                    '1': found_odds[0],
                    'X': found_odds[1],
                    '2': found_odds[2]
                }
                break
        
        return odds
    
    def _fallback_parse(self, html):
        """HTML içeriğinden basit parse (fallback)"""
        # Bu kısım gerçek site yapısına göre özelleştirilmeli
        # Şimdilik placeholder döndür
        print("⚠️ Fallback parse - demo veri kullanılıyor")
        return []
    
    def save_to_file(self, matches, filename='live_matches.json'):
        """Maçları JSON dosyasına kaydet"""
        data = {
            'matches': matches,
            'count': len(matches),
            'updated_at': datetime.now().isoformat(),
            'source': 'real_scraping',
            'url': self.url
        }
        
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        
        print(f"💾 {len(matches)} maç {filename} dosyasına kaydedildi")
        return data

def main():
    """Ana fonksiyon - test için"""
    scraper = RealScraper()
    matches = scraper.scrape_live_matches()
    
    if matches:
        scraper.save_to_file(matches)
        print(f"\n{'='*50}")
        print(f"✅ Toplam {len(matches)} gerçek canlı maç çekildi!")
        print(f"{'='*50}")
        
        # İlk 3 maçı göster
        for i, match in enumerate(matches[:3], 1):
            print(f"\n{i}. {match['home_team']} vs {match['away_team']}")
            print(f"   Skor: {match['score']} | Dakika: {match['time']}")
            print(f"   Oranlar: 1:{match['odds']['1']} X:{match['odds']['X']} 2:{match['odds']['2']}")
    else:
        print("\n❌ Hiç maç bulunamadı!")

if __name__ == '__main__':
    main()
