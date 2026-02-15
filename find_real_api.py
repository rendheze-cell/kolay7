#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Hititbet Gerçek API Endpoint Bulucu
Selenium ile gerçek API çağrılarını yakalar
"""

import asyncio
import json
import httpx
from datetime import datetime
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def find_api_endpoints():
    """Hititbet'in gerçek API endpoint'lerini bul"""
    
    base_url = "https://hititbet817.com"
    
    # Muhtemel API endpoint'leri
    api_endpoints = [
        # Modern SPA API patterns
        f"{base_url}/api/sports/live",
        f"{base_url}/api/sports/events/live",
        f"{base_url}/api/events/live",
        f"{base_url}/api/livebetting/events",
        f"{base_url}/api/sportsbook/live",
        
        # Category based
        f"{base_url}/api/category/2379/events",  # 2379 = soccer category  
        f"{base_url}/api/events?category=2379&live=true",
        
        # GraphQL
        f"{base_url}/graphql",
        f"{base_url}/api/graphql",
        
        # Pre-match
        f"{base_url}/api/sports/prematch",
        f"{base_url}/api/sportsbook/category/1",
        f"{base_url}/api/events?category=1&sport=soccer",
        
        # Legacy patterns
        f"{base_url}/sportsdata/live",
        f"{base_url}/feed/live",
        f"{base_url}/data/live.json",
        
        # WebSocket data endpoints
        f"{base_url}/ws/sports/data",
        f"{base_url}/api/ws/init",
    ]
    
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'tr-TR,tr;q=0.9',
        'Referer': f'{base_url}/livebetting/dashboard',
    }
    
    async with httpx.AsyncClient(headers=headers, timeout=15.0, verify=False, follow_redirects=True) as client:
        print("\n🔍 API Endpoint'leri taranıyor...\n")
        
        working_endpoints = []
        
        for endpoint in api_endpoints:
            try:
                response = await client.get(endpoint)
                
                if response.status_code == 200:
                    content_type = response.headers.get('content-type', '')
                    
                    if 'json' in content_type:
                        try:
                            data = response.json()
                            print(f"✅ {endpoint}")
                            print(f"   Status: {response.status_code}")
                            print(f"   Content-Type: {content_type}")
                            print(f"   Data preview: {str(data)[:200]}")
                            print()
                            
                            working_endpoints.append({
                                'url': endpoint,
                                'status': response.status_code,
                                'content_type': content_type,
                                'data_sample': data
                            })
                        except:
                            pass
                    elif response.status_code == 200:
                        print(f"⚠️  {endpoint} - HTTP 200 ama JSON değil ({content_type})")
                
            except Exception as e:
                # Silent fail
                pass
        
        if working_endpoints:
            print(f"\n✅ {len(working_endpoints)} çalışan API endpoint bulundu!\n")
            
            # Sonuçları kaydet
            with open('api_endpoints_found.json', 'w', encoding='utf-8') as f:
                json.dump(working_endpoints, f, indent=2, ensure_ascii=False)
                print("💾 Sonuçlar 'api_endpoints_found.json' dosyasına kaydedildi")
        else:
            print("\n❌ Çalışan JSON API endpoint bulunamadı")
            print("\n💡 Alternatif yöntemler:")
            print("   1. Selenium ile tarayıcı network loglarını yakala")
            print("   2. HTML'den JavaScript ile embedded data çıkar")
            print("   3. WebSocket bağlantısını takip et")

if __name__ == "__main__":
    asyncio.run(find_api_endpoints())
