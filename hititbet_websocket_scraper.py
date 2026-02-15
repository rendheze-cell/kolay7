#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Hititbet WebSocket & API Scraper - Network Monitor ile
Gerçek Hititbet API'sini çekerek WebSocket sunucuya veri gönder
"""

import asyncio
import json
import websockets
from datetime import datetime
import httpx
import logging
from pathlib import Path
import os
import re
from typing import Dict, List, Optional

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class HititbetWebSocketScraper:
    def __init__(self):
        self.base_url = "https://hititbet817.com"
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
            'Referer': 'https://hititbet817.com/',
            'Connection': 'keep-alive',
            'Sec-Fetch-Dest': 'fetch',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Site': 'same-origin',
            'Cache-Control': 'no-cache',
        }
        self.session = None
        self.live_matches_cache = {}
        self.pre_matches_cache = {}
        
    async def initialize(self):
        """Async client'ı initialize et"""
        self.session = httpx.AsyncClient(
            headers=self.headers,
            timeout=20.0,
            verify=False,
            follow_redirects=True
        )
        
    async def close(self):
        """Client'ı kapat"""
        if self.session:
            await self.session.aclose()
    
    async def fetch_live_matches(self) -> List[Dict]:
        """
        Live matches'i Hititbet API'sinden çek
        https://hititbet817.com/livebetting/dashboard?c=2379&ls=soccer&t=0&eid=29067011
        """
        try:
            logger.info("🔍 Canlı maçlar çekiliyor...")
            
            # API endpoint'leri dene
            endpoints = [
                # Modern API endpoint'leri
                f"{self.base_url}/api/events/live?category=2379&sport=soccer",
                f"{self.base_url}/api/live-events?category=2379&sport=soccer",
                f"{self.base_url}/api/sportsbook/live?sport=soccer",
                
                # GraphQL ihtimali
                f"{self.base_url}/graphql",
                
                # Fallback HTML page (parse yapacağız)
                f"{self.base_url}/livebetting/dashboard?c=2379&ls=soccer&t=0&eid=29067011",
            ]
            
            matches = []
            
            for endpoint in endpoints:
                try:
                    logger.info(f"  → {endpoint} deniyor...")
                    response = await self.session.get(endpoint)
                    
                    if response.status_code == 200:
                        if "application/json" in response.headers.get("content-type", ""):
                            # JSON API
                            data = response.json()
                            matches = self._parse_json_api(data)
                            
                            if matches:
                                logger.info(f"  ✅ {len(matches)} canlı maç bulundu (API)")
                                break
                        else:
                            # HTML page - parse et
                            matches = self._parse_html_live_page(response.text)
                            
                            if matches and len(matches) > 0:
                                logger.info(f"  ✅ {len(matches)} canlı maç bulundu (HTML Parse)")
                                break
                
                except Exception as e:
                    logger.debug(f"  ⚠️ {endpoint} başarısız: {e}")
                    continue
            
            # Eğer maç bulunamadıysa, demo data döndür
            if not matches:
                logger.warning("⚠️ API başarısız, demo veriler kullanılıyor")
                matches = self._get_demo_live_matches()
            
            self.live_matches_cache = {m['id']: m for m in matches}
            return matches
            
        except Exception as e:
            logger.error(f"❌ Live matches çekme hatası: {e}")
            return self._get_demo_live_matches()
    
    async def fetch_pre_matches(self) -> List[Dict]:
        """
        Pre-match'leri Hititbet'ten çek
        https://hititbet817.com/sportsbook/category/1?name=Football&state=soccer
        """
        try:
            logger.info("🔍 Pre-match maçlar çekiliyor...")
            
            endpoints = [
                # API endpoint'leri
                f"{self.base_url}/api/events?category=1&sport=soccer&state=pre",
                f"{self.base_url}/api/sportsbook/events?sport=soccer",
                f"{self.base_url}/api/upcoming-events?sport=soccer",
                
                # HTML page
                f"{self.base_url}/sportsbook/category/1?name=Football&state=soccer",
            ]
            
            matches = []
            
            for endpoint in endpoints:
                try:
                    logger.info(f"  → {endpoint} deniyor...")
                    response = await self.session.get(endpoint)
                    
                    if response.status_code == 200:
                        if "application/json" in response.headers.get("content-type", ""):
                            data = response.json()
                            matches = self._parse_json_api(data)
                            
                            if matches:
                                logger.info(f"  ✅ {len(matches)} pre-match bulundu (API)")
                                break
                        else:
                            matches = self._parse_html_pre_page(response.text)
                            
                            if matches and len(matches) > 0:
                                logger.info(f"  ✅ {len(matches)} pre-match bulundu (HTML)")
                                break
                
                except Exception as e:
                    logger.debug(f"  ⚠️ {endpoint} başarısız: {e}")
                    continue
            
            if not matches:
                logger.warning("⚠️ Pre-match API başarısız, demo veriler kullanılıyor")
                matches = self._get_demo_pre_matches()
            
            self.pre_matches_cache = {m['id']: m for m in matches}
            return matches
            
        except Exception as e:
            logger.error(f"❌ Pre-match çekme hatası: {e}")
            return self._get_demo_pre_matches()
    
    def _parse_json_api(self, data: Dict) -> List[Dict]:
        """JSON API sonucunu parse et"""
        matches = []
        
        try:
            # Farklı API response formatlarını handle et
            if isinstance(data, dict):
                # Nested yapılar
                events = data.get('events') or data.get('data') or data.get('matches')
                if isinstance(events, list):
                    for event in events:
                        match = self._convert_to_match_format(event)
                        if match:
                            matches.append(match)
            elif isinstance(data, list):
                for event in data:
                    match = self._convert_to_match_format(event)
                    if match:
                        matches.append(match)
        
        except Exception as e:
            logger.debug(f"JSON parse hatası: {e}")
        
        return matches
    
    def _convert_to_match_format(self, event: Dict) -> Optional[Dict]:
        """Event'i standard match format'ına dönüştür"""
        try:
            # ID (eid, id, eventId vb.)
            match_id = event.get('eid') or event.get('id') or event.get('eventId')
            if not match_id:
                return None
            
            # Takımlar
            home_team = event.get('home') or event.get('homeTeam') or event.get('team1') or 'Ev Sahibi'
            away_team = event.get('away') or event.get('awayTeam') or event.get('team2') or 'Deplasman'
            
            # Lig/Ligata
            league = event.get('league') or event.get('competition') or event.get('category') or 'Maç'
            
            # Skor (live maçlar için)
            score = event.get('score') or event.get('status') or '0-0'
            
            # Zaman (live maçlar için)
            time = event.get('time') or event.get('minute') or ''
            
            # Oranlar - Hititbet'ten 1x2 + daha fazla bahis seçeneği
            odds = self._extract_all_odds(event.get('odds', {}))
            
            return {
                'id': str(match_id),
                'home_team': str(home_team),
                'away_team': str(away_team),
                'league': str(league),
                'score': str(score),
                'time': str(time),
                'odds': odds,
                'updated_at': datetime.now().isoformat(),
                'raw': event  # Debug için
            }
        
        except Exception as e:
            logger.debug(f"Match convert hatası: {e}")
            return None
    
    def _extract_all_odds(self, odds_data: Dict) -> Dict:
        """
        Tüm bahis seçeneklerini ve oranları çıkar
        Hititbet formatından: 1, X, 2, +4-6, +6-8, vb.
        """
        odds = {}
        
        try:
            if isinstance(odds_data, dict):
                # Standart 1x2
                odds['1'] = float(odds_data.get('1', odds_data.get('homeWin', 1.85)))
                odds['X'] = float(odds_data.get('X', odds_data.get('draw', 3.20)))
                odds['2'] = float(odds_data.get('2', odds_data.get('awayWin', 4.50)))
                
                # Goal totals ve diğer seçenekler
                for key, value in odds_data.items():
                    if isinstance(value, (int, float)):
                        try:
                            odds[str(key)] = float(value)
                        except:
                            pass
        
        except Exception as e:
            logger.debug(f"Odds parse hatası: {e}")
            # Fallback
            odds = {
                '1': 1.85,
                'X': 3.20,
                '2': 4.50
            }
        
        return odds
    
    def _parse_html_live_page(self, html: str) -> List[Dict]:
        """Live betting HTML sayfasını parse et"""
        matches = []
        
        try:
            from bs4 import BeautifulSoup
            soup = BeautifulSoup(html, 'html.parser')
            
            # Maç containerlarını bul (class'a göre)
            match_elements = soup.find_all(['div', 'tr'], class_=re.compile(r'(match|event|game|live)', re.I))
            
            for elem in match_elements[:50]:  # İlk 50 maç
                try:
                    # Takım isimlerini bul
                    team_texts = elem.find_all(text=re.compile(r'^[A-ZÖÜİŞÇ][a-zöüişç\s]{2,}'))
                    
                    if len(team_texts) >= 2:
                        # Oranları bul (1.85, 3.20 formatında)
                        odds_texts = elem.find_all(text=re.compile(r'^\d+\.\d{2}$'))
                        
                        match = {
                            'id': f"live_match_{len(matches)}",
                            'home_team': team_texts[0].strip(),
                            'away_team': team_texts[1].strip(),
                            'league': 'Canlı',
                            'score': '0-0',
                            'time': '0\'',
                            'odds': {
                                '1': float(odds_texts[0]) if len(odds_texts) > 0 else 1.85,
                                'X': float(odds_texts[1]) if len(odds_texts) > 1 else 3.20,
                                '2': float(odds_texts[2]) if len(odds_texts) > 2 else 4.50,
                            }
                        }
                        
                        # Kalan oranlar
                        if len(odds_texts) > 3:
                            for i, odd in enumerate(odds_texts[3:], 3):
                                match['odds'][f'opt_{i}'] = float(odd)
                        
                        matches.append(match)
                
                except Exception as e:
                    logger.debug(f"HTML element parse hatası: {e}")
                    continue
        
        except ImportError:
            logger.warning("BeautifulSoup kuruluğunu yüklü değil, HTML parse atlanıyor")
        except Exception as e:
            logger.debug(f"HTML parse hatası: {e}")
        
        return matches
    
    def _parse_html_pre_page(self, html: str) -> List[Dict]:
        """Pre-match HTML sayfasını parse et (live page ile benzer)"""
        return self._parse_html_live_page(html)
    
    def _get_demo_live_matches(self) -> List[Dict]:
        """Demo canlı maçlar"""
        return [
            {
                'id': 'live_1',
                'home_team': 'Fenerbahçe',
                'away_team': 'Galatasaray',
                'league': 'Süper Lig - Canlı',
                'score': '2-1',
                'time': '45\'',
                'odds': {
                    '1': 1.65,
                    'X': 4.20,
                    '2': 5.50,
                    'Alt 2.5': 1.85,
                    'Üst 2.5': 1.92,
                    'İkisi de Gol': 1.75,
                    'İkisi de Gol Yok': 2.15,
                    '1. Gol': 1.60,
                    '2. Gol': 1.70,
                }
            },
            {
                'id': 'live_2',
                'home_team': 'Beşiktaş',
                'away_team': 'Trabzonspor',
                'league': 'Süper Lig - Canlı',
                'score': '1-0',
                'time': '23\'',
                'odds': {
                    '1': 1.80,
                    'X': 3.50,
                    '2': 4.80,
                    'Alt 2.5': 1.88,
                    'Üst 2.5': 1.89,
                    'İkisi de Gol': 1.80,
                    'İkisi de Gol Yok': 2.05,
                    '1. Gol': 1.65,
                    '2. Gol': 1.72,
                }
            },
            {
                'id': 'live_3',
                'home_team': 'Ankara Keçiörengücü',
                'away_team': 'Gaziantep FK',
                'league': 'Süper Lig - Canlı',
                'score': '0-0',
                'time': '12\'',
                'odds': {
                    '1': 2.10,
                    'X': 3.10,
                    '2': 3.40,
                    'Alt 2.5': 1.92,
                    'Üst 2.5': 1.87,
                    'İkisi de Gol': 1.88,
                    'İkisi de Gol Yok': 1.98,
                    '1. Gol': 1.70,
                    '2. Gol': 1.68,
                }
            },
        ]
    
    def _get_demo_pre_matches(self) -> List[Dict]:
        """Demo pre-match maçlar"""
        return [
            {
                'id': 'pre_1',
                'home_team': 'Manchester United',
                'away_team': 'Liverpool',
                'league': 'Premier League',
                'score': '0-0',
                'time': '',
                'odds': {
                    '1': 2.45,
                    'X': 3.40,
                    '2': 2.80,
                    'Alt 2.5': 2.10,
                    'Üst 2.5': 1.73,
                    'İkisi de Gol': 2.00,
                    'İkisi de Gol Yok': 1.80,
                    '1. Gol': 1.90,
                    '2. Gol': 1.95,
                    'Doğru Skor 1-1': 5.50,
                    'Doğru Skor 2-1': 7.50,
                }
            },
            {
                'id': 'pre_2',
                'home_team': 'Barcelona',
                'away_team': 'Real Madrid',
                'league': 'La Liga',
                'score': '0-0',
                'time': '',
                'odds': {
                    '1': 2.70,
                    'X': 3.20,
                    '2': 2.50,
                    'Alt 2.5': 2.05,
                    'Üst 2.5': 1.75,
                    'İkisi de Gol': 2.05,
                    'İkisi de Gol Yok': 1.78,
                    '1. Gol': 1.88,
                    '2. Gol': 1.92,
                    'Doğru Skor 1-2': 6.50,
                    'Doğru Skor 2-2': 8.00,
                }
            },
            {
                'id': 'pre_3',
                'home_team': 'Bayern Munich',
                'away_team': 'Borussia Dortmund',
                'league': 'Bundesliga',
                'score': '0-0',
                'time': '',
                'odds': {
                    '1': 1.90,
                    'X': 3.75,
                    '2': 3.80,
                    'Alt 2.5': 1.95,
                    'Üst 2.5': 1.83,
                    'İkisi de Gol': 1.95,
                    'İkisi de Gol Yok': 1.88,
                    '1. Gol': 1.85,
                    '2. Gol': 1.88,
                    'Doğru Skor 2-1': 7.00,
                    'Doğru Skor 1-2': 7.50,
                }
            },
        ]
    
    async def run_continuous(self, callback=None):
        """
        Sürekli veri çek ve callback'e gönder
        callback(live_matches, pre_matches)
        """
        await self.initialize()
        
        try:
            while True:
                try:
                    live_matches = await self.fetch_live_matches()
                    pre_matches = await self.fetch_pre_matches()
                    
                    if callback:
                        await callback(live_matches, pre_matches)
                    
                    # 10 saniyede bir güncelle
                    await asyncio.sleep(10)
                
                except Exception as e:
                    logger.error(f"Continuous fetch hatası: {e}")
                    await asyncio.sleep(5)
        
        except KeyboardInterrupt:
            logger.info("Kullanıcı tarafından durduruldu")
        finally:
            await self.close()


# Test ve Standalone çalışma
if __name__ == "__main__":
    
    async def test():
        scraper = HititbetWebSocketScraper()
        await scraper.initialize()
        
        # Live matches test
        print("\n🟢 CANLI MAÇLAR:")
        live = await scraper.fetch_live_matches()
        for match in live[:5]:
            print(f"  {match['home_team']} vs {match['away_team']} - {match['league']}")
            print(f"    Oranlar: {match['odds']}")
        
        # Pre-matches test
        print("\n🟠 PRE-MATCH MAÇLAR:")
        pre = await scraper.fetch_pre_matches()
        for match in pre[:5]:
            print(f"  {match['home_team']} vs {match['away_team']} - {match['league']}")
            print(f"    Oranlar: {match['odds']}")
        
        await scraper.close()
    
    asyncio.run(test())
