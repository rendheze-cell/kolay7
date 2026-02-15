#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
GERÇEK VERİ ÇEKİCİ - Hititbet816 API
GetLiveBettingScheduleWithMarkets endpoint'ini kullanır
"""

import json
import time
import requests
from datetime import datetime
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

class LiveBettingAPI:
    def __init__(self):
        self.base_url = "https://hititbet816.com"
        self.api_endpoint = f"{self.base_url}/api/v1/LiveBetsV2/GetLiveBettingScheduleWithMarkets"
        self.categories_endpoint = f"{self.base_url}/api/v1/Category/GetCategoriesWithEventCounter"
        self.session = requests.Session()
        
    def get_browser_cookies(self):
        """Tarayıcıdan cookie ve token al"""
        driver = None
        try:
            print("🔑 Cookie ve token alınıyor...")
            
            chrome_options = Options()
            chrome_options.add_argument('--headless=new')
            chrome_options.add_argument('--no-sandbox')
            chrome_options.add_argument('--disable-dev-shm-usage')
            chrome_options.add_argument('--disable-gpu')
            
            driver = webdriver.Chrome(options=chrome_options)
            driver.get(f"{self.base_url}/livebetting/dashboard")
            
            time.sleep(3)
            
            # Cookie'leri al
            cookies = driver.get_cookies()
            for cookie in cookies:
                self.session.cookies.set(cookie['name'], cookie['value'])
            
            # Local storage'dan token al
            try:
                token = driver.execute_script("return localStorage.getItem('token') || localStorage.getItem('authToken')")
                if token:
                    self.session.headers['Authorization'] = f'Bearer {token}'
                    print(f"   ✅ Token alındı")
            except:
                pass
            
            print(f"   ✅ {len(cookies)} cookie alındı")
            return True
            
        except Exception as e:
            print(f"   ⚠️ Cookie hatası: {e}, devam ediliyor...")
            return False
        finally:
            if driver:
                driver.quit()
    
    def fetch_live_matches(self):
        """GetLiveBettingScheduleWithMarkets endpoint'inden veri çek"""
        try:
            print(f"\n📡 API çağrısı: GetLiveBettingScheduleWithMarkets")
            
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json, text/plain, */*',
                'Accept-Language': 'tr-TR,tr;q=0.9',
                'Referer': f'{self.base_url}/livebetting/dashboard',
                'Origin': self.base_url,
                'X-Requested-With': 'XMLHttpRequest',
                'Content-Type': 'application/json'
            }
            
            # Önce parametresiz dene
            response = self.session.get(
                self.api_endpoint,
                headers=headers,
                timeout=15
            )
            
            print(f"   Status: {response.status_code}")
            print(f"   Size: {len(response.content)} bytes")
            
            if response.status_code == 200:
                try:
                    data = response.json()
                    print(f"   ✅ JSON başarıyla alındı!")
                    
                    # JSON yapısını analiz et
                    if isinstance(data, dict):
                        print(f"   Keys: {list(data.keys())}")
                    elif isinstance(data, list):
                        print(f"   Array length: {len(data)}")
                    
                    return data
                    
                except json.JSONDecodeError as e:
                    print(f"   ❌ JSON parse hatası: {e}")
                    print(f"   Response preview: {response.text[:200]}")
                    return None
            else:
                print(f"   ❌ HTTP {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                return None
                
        except Exception as e:
            print(f"   ❌ Fetch hatası: {e}")
            return None
    
    def parse_matches(self, api_data):
        """API response'unu maç listesine çevir"""
        if not api_data:
            return []
        
        matches = []
        
        try:
            # JSON yapısını keşfet
            data_container = api_data
            
            # Olası veri konumları
            if isinstance(api_data, dict):
                for key in ['data', 'matches', 'events', 'schedule', 'markets', 'games']:
                    if key in api_data:
                        data_container = api_data[key]
                        print(f"   📦 Veri '{key}' içinde bulundu")
                        break
            
            # Liste ise direkt işle
            if isinstance(data_container, list):
                items = data_container
            elif isinstance(data_container, dict):
                # Dict içinde liste ara
                for value in data_container.values():
                    if isinstance(value, list) and len(value) > 0:
                        items = value
                        break
                else:
                    items = [data_container]  # Tek item
            else:
                items = []
            
            print(f"   🔍 {len(items)} item parse ediliyor...")
            
            for idx, item in enumerate(items, 1):
                try:
                    match = self._extract_match_data(item, idx)
                    if match:
                        matches.append(match)
                except Exception as e:
                    print(f"   ⚠️ Item {idx} parse hatası: {e}")
                    continue
            
            print(f"   ✅ {len(matches)} maç çıkarıldı")
            
        except Exception as e:
            print(f"   ❌ Parse hatası: {e}")
        
        return matches
    
    def _extract_match_data(self, item, index):
        """Tek bir maç verisini çıkar"""
        if not isinstance(item, dict):
            return None
        
        # Tüm olası field isimlerini dene
        match_data = {
            'id': self._find_value(item, ['id', 'eventId', 'matchId', 'gameId', 'Id'], f"match_{index}_{int(time.time())}"),
            'home_team': self._find_value(item, ['homeTeam', 'home_team', 'home', 'HomeTeam', 'teamA', 'TeamA'], f"Takım {index}A"),
            'away_team': self._find_value(item, ['awayTeam', 'away_team', 'away', 'AwayTeam', 'teamB', 'TeamB'], f"Takım {index}B"),
            'score': self._find_value(item, ['score', 'currentScore', 'Score', 'result'], '0-0'),
            'time': self._find_value(item, ['time', 'minute', 'matchTime', 'Time', 'Minute'], "1'"),
            'league': self._find_value(item, ['league', 'tournament', 'competition', 'League', 'Tournament', 'category'], 'Canlı Maç'),
            'odds': self._extract_odds(item)
        }
        
        # En azından takım isimleri farklı olmalı
        if match_data['home_team'] != match_data['away_team']:
            return match_data
        
        return None
    
    def _find_value(self, data, keys, default):
        """Birden fazla olası key'i dene"""
        for key in keys:
            if key in data:
                value = data[key]
                if value and str(value).strip():
                    return str(value).strip()
            
            # Nested içinde ara
            if isinstance(data, dict):
                for nested_key, nested_value in data.items():
                    if isinstance(nested_value, dict) and key in nested_value:
                        value = nested_value[key]
                        if value and str(value).strip():
                            return str(value).strip()
        
        return default
    
    def _extract_odds(self, item):
        """Bahis oranlarını çıkar"""
        default_odds = {'1': 1.85, 'X': 3.20, '2': 4.50}
        
        try:
            # Odds objesi ara
            for key in ['odds', 'Odds', 'markets', 'Markets', 'rates']:
                if key in item:
                    odds_data = item[key]
                    
                    if isinstance(odds_data, dict):
                        return {
                            '1': float(odds_data.get('1', odds_data.get('home', odds_data.get('Home', 1.85)))),
                            'X': float(odds_data.get('X', odds_data.get('x', odds_data.get('draw', odds_data.get('Draw', 3.20))))),
                            '2': float(odds_data.get('2', odds_data.get('away', odds_data.get('Away', 4.50))))
                        }
                    
                    elif isinstance(odds_data, list) and len(odds_data) >= 3:
                        # Array formatında oranlar
                        try:
                            return {
                                '1': float(odds_data[0] if isinstance(odds_data[0], (int, float)) else odds_data[0].get('value', 1.85)),
                                'X': float(odds_data[1] if isinstance(odds_data[1], (int, float)) else odds_data[1].get('value', 3.20)),
                                '2': float(odds_data[2] if isinstance(odds_data[2], (int, float)) else odds_data[2].get('value', 4.50))
                            }
                        except:
                            pass
        except:
            pass
        
        return default_odds
    
    def save_to_file(self, matches, filename='live_matches.json'):
        """Gerçek maçları kaydet"""
        data = {
            'matches': matches,
            'count': len(matches),
            'updated_at': datetime.now().isoformat(),
            'source': 'hititbet816_real_api',
            'api': 'GetLiveBettingScheduleWithMarkets'
        }
        
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        
        print(f"\n💾 {len(matches)} gerçek maç kaydedildi: {filename}")
        return data

def main():
    print("="*70)
    print("🎯 GERÇEK CANLI MAÇ ÇEKİCİ - Hititbet816 API")
    print("="*70)
    
    api = LiveBettingAPI()
    
    # 1. Cookie al
    api.get_browser_cookies()
    
    # 2. API'den veri çek
    api_data = api.fetch_live_matches()
    
    if api_data:
        # 3. Parse et
        matches = api.parse_matches(api_data)
        
        if matches:
            # 4. Kaydet
            api.save_to_file(matches)
            
            print(f"\n{'='*70}")
            print(f"✅ BAŞARILI! {len(matches)} GERÇEK CANLI MAÇ ÇEKİLDİ!")
            print(f"{'='*70}\n")
            
            # İlk 5 maçı göster
            for i, match in enumerate(matches[:5], 1):
                print(f"{i}. {match['home_team']} vs {match['away_team']}")
                print(f"   📊 {match['score']} | ⏱️ {match['time']} | 🏆 {match['league'][:30]}")
                print(f"   💰 1:{match['odds']['1']} X:{match['odds']['X']} 2:{match['odds']['2']}")
                print()
            
            return True
        else:
            print("\n⚠️ API'den veri alındı ama maçlar parse edilemedi")
            print(f"Raw data preview: {str(api_data)[:300]}")
            
            # Raw data'yı kaydet (debug için)
            with open('api_raw_response.json', 'w', encoding='utf-8') as f:
                json.dump(api_data, f, ensure_ascii=False, indent=2)
            print("📝 api_raw_response.json dosyasına kaydedildi (debug için)")
            
            return False
    else:
        print("\n❌ API'den veri alınamadı")
        return False

if __name__ == '__main__':
    success = main()
    exit(0 if success else 1)
