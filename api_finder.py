#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
API Endpoint Bulucu
Hititbet816.com'un gerçek API endpoint'lerini bulur
"""

import requests
import json
from datetime import datetime

class APIFinder:
    def __init__(self):
        self.base_url = "https://hititbet816.com"
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
            'Referer': 'https://hititbet816.com/livebetting/dashboard',
            'Origin': 'https://hititbet816.com'
        })
    
    def test_endpoints(self):
        """Olası API endpoint'lerini test et"""
        
        # Yaygın API endpoint pattern'leri
        endpoints = [
            # REST API patterns
            "/api/live",
            "/api/live/matches",
            "/api/livebetting/matches",
            "/api/sportsbook/live",
            "/api/sports/live",
            
            # Sportsbook service patterns
            "/sportsbook-service/api/live",
            "/sportsbook-service/live/matches",
            "/betting-service/api/live",
            
            # BetAPI patterns
            "/betapi/live",
            "/betapi/matches/live",
            "/betapi/v1/live",
            
            # Feed patterns
            "/feed/live",
            "/livefeed/matches",
            "/odds/live",
            
            # Angular API patterns (son dönem SPA'lar)
            "/api/v1/live-betting",
            "/api/v2/sports/live",
            "/rest/live/matches",
            
            # WebSocket fallback (HTTP endpoint)
            "/ws/live",
            "/socket/live/matches"
        ]
        
        print(f"🔍 {len(endpoints)} endpoint test ediliyor...\n")
        
        working_endpoints = []
        
        for endpoint in endpoints:
            url = f"{self.base_url}{endpoint}"
            try:
                response = self.session.get(url, timeout=5)
                
                status = response.status_code
                content_type = response.headers.get('Content-Type', '')
                
                # Başarılı ve JSON dönen endpoint'leri bul
                if status == 200:
                    if 'application/json' in content_type:
                        try:
                            data = response.json()
                            print(f"✅ {endpoint}")
                            print(f"   Status: {status} | Type: JSON")
                            print(f"   Data keys: {list(data.keys())[:5] if isinstance(data, dict) else 'Array'}")
                            print(f"   Size: {len(str(data))} bytes\n")
                            
                            working_endpoints.append({
                                'endpoint': endpoint,
                                'url': url,
                                'data': data
                            })
                        except:
                            print(f"⚠️ {endpoint} - JSON parse hatası")
                    else:
                        print(f"🔸 {endpoint} - Status: {status} (HTML response)")
                elif status == 401 or status == 403:
                    print(f"🔐 {endpoint} - Auth gerekli ({status})")
                elif status == 404:
                    pass  # Sessiz geç
                else:
                    print(f"❌ {endpoint} - Status: {status}")
                    
            except requests.exceptions.Timeout:
                print(f"⏱️ {endpoint} - Timeout")
            except Exception as e:
                pass  # Sessiz geç
        
        print(f"\n{'='*60}")
        print(f"📊 Sonuç: {len(working_endpoints)} çalışan endpoint bulundu")
        print(f"{'='*60}\n")
        
        return working_endpoints
    
    def save_results(self, endpoints):
        """Bulunan endpoint'leri kaydet"""
        if not endpoints:
            print("❌ Hiç çalışan endpoint bulunamadı")
            return
        
        result = {
            'found_at': datetime.now().isoformat(),
            'base_url': self.base_url,
            'working_endpoints': endpoints
        }
        
        with open('api_endpoints.json', 'w', encoding='utf-8') as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        
        print(f"💾 Sonuçlar api_endpoints.json dosyasına kaydedildi")
        
        # En iyi endpoint'i göster
        if endpoints:
            best = endpoints[0]
            print(f"\n🎯 En iyi endpoint: {best['endpoint']}")
            print(f"   URL: {best['url']}")

def main():
    finder = APIFinder()
    endpoints = finder.test_endpoints()
    finder.save_results(endpoints)
    
    if endpoints:
        print("\n✅ API endpoint'leri bulundu! Artık gerçek veri çekebiliriz.")
    else:
        print("\n⚠️ Direkt API endpoint bulunamadı.")
        print("   Alternatif: Selenium/Playwright ile JavaScript rendering gerekebilir")

if __name__ == '__main__':
    main()
