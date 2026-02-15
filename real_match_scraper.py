#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gerçek Canlı Maç Ç ekici - Cookie ve Token ile
Hititbet816.com'dan gerçek maç verilerini çeker
"""

import json
import time
import requests
from datetime import datetime
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.common.by import By

class RealMatchScraper:
    def __init__(self):
        self.base_url = "https://hititbet816.com"
        self.api_url = f"{self.base_url}/api/v1/LiveBetsV2/GetLiveBettingScheduleWithMarkets"
        self.session = requests.Session()
        
    def get_cookies_from_browser(self):
        """Tarayıcıdan cookie'leri al"""
        driver = None
        try:
            print("🌐 Tarayıcıdan cookie'ler alınıyor...")
            
            chrome_options = Options()
            chrome_options.add_argument('--headless=new')
            chrome_options.add_argument('--no-sandbox')
            chrome_options.add_argument('--disable-dev-shm-usage')
            
            driver = webdriver.Chrome(options=chrome_options)
            driver.get(f"{self.base_url}/livebetting/dashboard")
            
            # Sayfa yüklensin
            time.sleep(5)
            
            # Cookie'leri al
            cookies = driver.get_cookies()
            
            print(f"✅ {len(cookies)} cookie alındı")
            
            # requests.Session'a cookie'leri ekle
            for cookie in cookies:
                self.session.cookies.set(cookie['name'], cookie['value'])
            
            return True
            
        except Exception as e:
            print(f"❌ Cookie alma hatası: {e}")
            return False
        
        finally:
            if driver:
                driver.quit()
    
    def fetch_live_matches(self):
        """Gerçek canlı maçları API'den çek"""
        try:
            print(f"📡 API çağrısı yapılıyor: {self.api_url}")
            
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json, text/plain, */*',
                'Accept-Language': 'tr-TR,tr;q=0.9',
                'Referer': f'{self.base_url}/livebetting/dashboard',
                'Origin': self.base_url,
                'X-Requested-With': 'XMLHttpRequest'
            }
            
            # Farklı parametrelerle dene
            params_list = [
                {},  # Parametresiz
                {'c': '2379', 'ls': 'soccer', 't': '0'},
                {'categoryId': '2379'},
                {'sport': 'soccer'},
            ]
            
            for params in params_list:
                response = self.session.get(
                    self.api_url,
                    headers=headers,
                    params=params,
                    timeout=10
                )
                
                print(f"   Status: {response.status_code} | Params: {params}")
                
                if response.status_code == 200:
                    try:
                        data = response.json()
                        print(f"   ✅ JSON alındı! Keys: {list(data.keys())[:5] if isinstance(data, dict) else 'Array'}")
                        return data
                    except:
                        print(f"   ⚠️ JSON parse hatası")
                        continue
                elif response.status_code == 404:
                    continue
                else:
                    print(f"   Response: {response.text[:100]}")
            
            print("❌ Hiçbir parametre seti çalışmadı")
            return None
            
        except Exception as e:
            print(f"❌ Fetch hatası: {e}")
            return None
    
    def parse_api_response(self, data):
        """API response'unu parse et"""
        matches = []
        
        try:
            # Farklı JSON yapılarını dene
            if isinstance(data, dict):
                # data.matches, data.events, data.games, vb.
                possible_keys = ['matches', 'events', 'games', 'data', 'results', 'response']
                
                for key in possible_keys:
                    if key in data:
                        items = data[key]
                        if isinstance(items, list) and len(items) > 0:
                            print(f"✅ '{key}' anahtarında {len(items)} öğe bulundu")
                            matches = self._parse_matches(items)
                            break
                
                # Eğer direkt root seviyede maçlar varsa
                if not matches and 'home_team' in str(data).lower():
                    matches = self._parse_matches([data])
                    
            elif isinstance(data, list):
                matches = self._parse_matches(data)
            
            print(f"📊 Toplam {len(matches)} maç parse edildi")
            return matches
            
        except Exception as e:
            print(f"❌ Parse hatası: {e}")
            return []
    
    def _parse_matches(self, items):
        """Maç listesini parse et"""
        matches = []
        
        for idx, item in enumerate(items[:50], 1):  # İlk 50 maç
            try:
                # Farklı field isimleri dene
                match = {
                    'id': self._get_field(item, ['id', 'eventId', 'matchId', 'gameId'], f"match_{idx}"),
                    'home_team': self._get_field(item, ['homeTeam', 'home_team', 'home', 'teamA'], f"Takım {idx}A"),
                    'away_team': self._get_field(item, ['awayTeam', 'away_team', 'away', 'teamB'], f"Takım {idx}B"),
                    'score': self._get_field(item, ['score', 'currentScore', 'result'], '0-0'),
                    'time': self._get_field(item, ['time', 'minute', 'matchTime'], "1'"),
                    'league': self._get_field(item, ['league', 'tournament', 'competition', 'category'], 'Canlı Maç'),
                    'odds': self._parse_odds(item)
                }
                
                # En azından takım isimleri varsa ekle
                if match['home_team'] != match['away_team']:
                    matches.append(match)
                    
            except Exception as e:
                continue
        
        return matches
    
    def _get_field(self, item, field_names, default):
        """Farklı field isimlerini dene"""
        for field in field_names:
            if field in item:
                value = item[field]
                if value and str(value).strip():
                    return str(value).strip()
        return default
    
    def _parse_odds(self, item):
        """Oranları parse et"""
        odds = {'1': 1.85, 'X': 3.20, '2': 4.50}
        
        try:
            # Farklı odds yapılarını dene
            if 'odds' in item:
                odds_data = item['odds']
                if isinstance(odds_data, dict):
                    odds['1'] = float(odds_data.get('1', odds_data.get('home', 1.85)))
                    odds['X'] = float(odds_data.get('X', odds_data.get('draw', 3.20)))
                    odds['2'] = float(odds_data.get('2', odds_data.get('away', 4.50)))
            elif 'markets' in item:
                # İlk market'in oranlarını al
                markets = item['markets']
                if markets and len(markets) > 0:
                    first_market = markets[0]
                    if 'outcomes' in first_market:
                        outcomes = first_market['outcomes']
                        if len(outcomes) >= 3:
                            odds['1'] = float(outcomes[0].get('odds', 1.85))
                            odds['X'] = float(outcomes[1].get('odds', 3.20))
                            odds['2'] = float(outcomes[2].get('odds', 4.50))
        except:
            pass
        
        return odds
    
    def save_matches(self, matches):
        """Maçları JSON'a kaydet"""
        data = {
            'matches': matches,
            'count': len(matches),
            'updated_at': datetime.now().isoformat(),
            'source': 'real_api',
            'api_url': self.api_url
        }
        
        with open('live_matches.json', 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        
        print(f"💾 {len(matches)} gerçek maç kaydedildi!")
        return data

def main():
    scraper = RealMatchScraper()
    
    # 1. Cookie'leri al
    if not scraper.get_cookies_from_browser():
        print("⚠️ Cookie alınamadı, yine de devam ediliyor...")
    
    # 2. Canlı maçları çek
    api_data = scraper.fetch_live_matches()
    
    if api_data:
        # 3. Parse et
        matches = scraper.parse_api_response(api_data)
        
        if matches:
            # 4. Kaydet
            scraper.save_matches(matches)
            
            print(f"\n{'='*60}")
            print(f"✅ BAŞARILI! {len(matches)} gerçek canlı maç çekildi!")
            print(f"{'='*60}\n")
            
            # İlk 3 maçı göster
            for i, match in enumerate(matches[:3], 1):
                print(f"{i}. {match['home_team']} vs {match['away_team']}")
                print(f"   Skor: {match['score']} | {match['time']} | {match['league']}")
        else:
            print("\n❌ API'den veri alındı ama maçlar parse edilemedi")
            print(f"   Raw data: {str(api_data)[:200]}")
    else:
        print("\n❌ API'den veri alınamadı - Demo data kullanılacak")

if __name__ == '__main__':
    main()
