#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Network Monitor - Chrome DevTools Protocol ile API yakala
Tarayıcının gerçek API çağrılarını yakalayıp kaydeder
"""

import json
import time
from datetime import datetime
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.desired_capabilities import DesiredCapabilities

class NetworkMonitor:
    def __init__(self):
        self.url = "https://hititbet816.com/livebetting/dashboard?c=2379&ls=soccer&t=0"
        self.api_calls = []
        
    def setup_driver(self):
        """Network logging aktif Chrome driver"""
        chrome_options = Options()
        chrome_options.add_argument('--headless=new')
        chrome_options.add_argument('--no-sandbox')
        chrome_options.add_argument('--disable-dev-shm-usage')
        chrome_options.add_argument('--disable-gpu')
        chrome_options.add_argument('user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
        
        # Performance logging ekle (network activity için)
        chrome_options.set_capability('goog:loggingPrefs', {'performance': 'ALL'})
        
        driver = webdriver.Chrome(options=chrome_options)
        driver.set_page_load_timeout(30)
        
        return driver
    
    def capture_network_traffic(self):
        """Tarayıcının network activity'sini yakala"""
        driver = None
        try:
            print(f"🌐 Tarayıcı açılıyor: {self.url}")
            driver = self.setup_driver()
            
            print("📡 Network monitoring başladı...")
            driver.get(self.url)
            
            # JavaScript yüklensin ve API çağrıları gerçekleşsin
            print("⏳ Sayfa yükleniyor (10 saniye)...")
            time.sleep(10)
            
            # Performance log'ları al
            print("📊 Network logları analiz ediliyor...")
            logs = driver.get_log('performance')
            
            # API çağrılarını filtrele
            api_calls = self._extract_api_calls(logs)
            
            print(f"\n✅ {len(api_calls)} API çağrısı yakalandı!")
            
            return api_calls
            
        except Exception as e:
            print(f"❌ Hata: {e}")
            return []
        
        finally:
            if driver:
                driver.quit()
    
    def _extract_api_calls(self, logs):
        """Performance log'larından API çağrılarını çıkar"""
        api_calls = []
        
        for entry in logs:
            try:
                log = json.loads(entry['message'])
                message = log.get('message', {})
                method = message.get('method', '')
                
                # Network request'leri yakala
                if method == 'Network.responseReceived':
                    response = message.get('params', {}).get('response', {})
                    url = response.get('url', '')
                    mime_type = response.get('mimeType', '')
                    status = response.get('status', 0)
                    
                    # JSON API çağrılarını filtrele
                    if ('application/json' in mime_type or 
                        'api' in url.lower() or
                        'sportsbook' in url.lower() or
                        'live' in url.lower() or
                        'match' in url.lower()):
                        
                        # Base URL dışındaki çağrıları al
                        if 'hititbet816.com' in url and not url.endswith('.js') and not url.endswith('.css'):
                            call_info = {
                                'url': url,
                                'status': status,
                                'mime_type': mime_type,
                                'method': response.get('requestHeaders', {}).get(':method', 'GET')
                            }
                            
                            if call_info not in api_calls:
                                api_calls.append(call_info)
                                print(f"   🔹 {call_info['method']} {url.replace('https://hititbet816.com', '')[:80]}")
                
            except Exception as e:
                continue
        
        return api_calls
    
    def save_results(self, api_calls):
        """Bulunan API çağrılarını kaydet"""
        result = {
            'captured_at': datetime.now().isoformat(),
            'source_url': self.url,
            'api_calls': api_calls,
            'count': len(api_calls)
        }
        
        with open('network_capture.json', 'w', encoding='utf-8') as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        
        print(f"\n💾 Network capture kaydedildi: network_capture.json")
        
        # JSON dönen endpoint'leri özel göster
        json_endpoints = [call for call in api_calls if 'json' in call.get('mime_type', '').lower()]
        
        if json_endpoints:
            print(f"\n🎯 JSON dönen endpoint'ler ({len(json_endpoints)}):")
            for call in json_endpoints[:5]:
                print(f"   • {call['url']}")

def main():
    monitor = NetworkMonitor()
    api_calls = monitor.capture_network_traffic()
    
    if api_calls:
        monitor.save_results(api_calls)
        print("\n✅ API endpoint'leri yakalandı!")
        print("   Artık bu URL'leri kullanarak gerçek veri çekebiliriz.")
    else:
        print("\n❌ Hiç API çağrısı yakalanamadı")
        print("   Site çok ağır koruma kullanıyor olabilir (CloudFlare, vb.)")

if __name__ == '__main__':
    main()
