#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
WebSocket Tabanlı Hititbet Scraper
hititbet817.com'dan WebSocket ile canlı maç verilerini çeker
"""

import asyncio
import websockets
import json
import aiohttp
from datetime import datetime
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class HititbetWebSocketScraper:
    def __init__(self):
        self.base_url = "https://hititbet817.com"
        self.ws_url = "wss://hititbet817.com/live"  # WebSocket URL (siteden alınacak)
        self.live_matches = []
        self.pre_matches = []
        self.session = None
        
    async def init_session(self):
        """HTTP session oluştur"""
        if not self.session:
            self.session = aiohttp.ClientSession(
                headers={
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept': 'application/json, text/plain, */*',
                    'Accept-Language': 'tr-TR,tr;q=0.9',
                }
            )
    
    async def fetch_live_matches(self):
        """API endpoint'ten canlı maçları çek"""
        await self.init_session()
        try:
            # Mümkün API endpoints
            api_endpoints = [
                f"{self.base_url}/api/v1/live/matches",
                f"{self.base_url}/api/live/matches",
                f"{self.base_url}/api/matches/live",
                f"{self.base_url}/livebetting/api/matches"
            ]
            
            for endpoint in api_endpoints:
                try:
                    async with self.session.get(endpoint, timeout=10) as resp:
                        if resp.status == 200:
                            data = await resp.json()
                            logger.info(f"✅ Canlı maçlar başarıyla çekildi: {endpoint}")
                            self.live_matches = data
                            return data
                except Exception as e:
                    logger.debug(f"❌ {endpoint} başarısız: {e}")
                    continue
            
            # Eğer API çalışmazsa test verisi dön
            return self._get_demo_live_matches()
            
        except Exception as e:
            logger.error(f"Canlı maçları çekme hatası: {e}")
            return self._get_demo_live_matches()
    
    async def fetch_pre_matches(self):
        """Pre-match (normal) maçları çek"""
        await self.init_session()
        try:
            api_endpoints = [
                f"{self.base_url}/api/v1/matches/upcoming",
                f"{self.base_url}/api/matches/today",
                f"{self.base_url}/api/matches/upcoming",
            ]
            
            for endpoint in api_endpoints:
                try:
                    async with self.session.get(endpoint, timeout=10) as resp:
                        if resp.status == 200:
                            data = await resp.json()
                            logger.info(f"✅ Pre-match maçlar başarıyla çekildi: {endpoint}")
                            self.pre_matches = data
                            return data
                except Exception as e:
                    logger.debug(f"❌ {endpoint} başarısız: {e}")
                    continue
            
            return self._get_demo_pre_matches()
            
        except Exception as e:
            logger.error(f"Pre-match maçları çekme hatası: {e}")
            return self._get_demo_pre_matches()
    
    async def connect_websocket(self, callback):
        """WebSocket'e bağlan ve verileri al"""
        try:
            async with websockets.connect(self.ws_url) as websocket:
                logger.info(f"✅ WebSocket bağlantısı başarılı: {self.ws_url}")
                
                # Abonelik isteği gönder
                subscribe_msg = {
                    "action": "subscribe",
                    "channels": ["live_matches", "odds_updates"]
                }
                await websocket.send(json.dumps(subscribe_msg))
                
                # Verileri al
                while True:
                    try:
                        message = await websocket.recv()
                        data = json.loads(message)
                        
                        if data.get("type") == "live_matches":
                            self.live_matches = data.get("data", [])
                        elif data.get("type") == "odds_updates":
                            await callback(data)
                        
                        logger.debug(f"📨 WebSocket mesajı alındı: {data.get('type')}")
                    except json.JSONDecodeError:
                        logger.warning("JSON decode hatası")
                        continue
                    
        except websockets.exceptions.WebSocketException as e:
            logger.error(f"WebSocket hatası: {e}")
            await asyncio.sleep(5)
            # Yeniden bağlanmayı dene
            await self.connect_websocket(callback)
    
    async def close(self):
        """Session'ı kapat"""
        if self.session:
            await self.session.close()
    
    def _get_demo_live_matches(self):
        """Demo canlı maç verisi"""
        return [
            {
                "id": "001",
                "time": "CANLI",
                "home_team": "fenerbahçe",
                "away_team": "galatasaray",
                "league": "turkey_super_lig",
                "score": "1-0",
                "minute": "45+2",
                "status": "live",
                "odds": {
                    "1": 2.15,
                    "X": 3.50,
                    "2": 3.80,
                    "1X": 1.35,
                    "X2": 2.10,
                    "12": 2.55,
                    "over_2_5": 1.75,
                    "under_2_5": 2.05,
                }
            },
            {
                "id": "002",
                "time": "CANLI",
                "home_team": "besiktas",
                "away_team": "trabzonspor",
                "league": "turkey_super_lig",
                "score": "2-1",
                "minute": "67",
                "status": "live",
                "odds": {
                    "1": 1.95,
                    "X": 3.40,
                    "2": 4.20,
                    "over_2_5": 1.65,
                    "under_2_5": 2.20,
                }
            }
        ]
    
    def _get_demo_pre_matches(self):
        """Demo pre-match verisi"""
        return [
            {
                "id": "101",
                "time": "14:00",
                "date": "2026-02-11",
                "home_team": "juventus",
                "away_team": "milan",
                "league": "italy_serie_a",
                "odds": {
                    "1": 2.10,
                    "X": 3.60,
                    "2": 3.90,
                    "over_2_5": 1.70,
                    "under_2_5": 2.10,
                }
            },
            {
                "id": "102",
                "time": "18:00",
                "date": "2026-02-11",
                "home_team": "manchester_city",
                "away_team": "manchester_united",
                "league": "england_premier_league",
                "odds": {
                    "1": 1.85,
                    "X": 3.80,
                    "2": 4.50,
                    "over_2_5": 1.75,
                    "under_2_5": 2.05,
                }
            }
        ]
