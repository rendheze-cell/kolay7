#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
WebSocket Server - Frontend'e canlı verileri sunan
Hititbet API'sinden gerçek veri çekerek WebSocket üzerinden sunuyor
"""

import asyncio
import json
import websockets
from http.server import HTTPServer, BaseHTTPRequestHandler
import threading
import logging
import os
from datetime import datetime
from pathlib import Path
import mimetypes

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Hititbet Scraper'ı import et
try:
    from hititbet_advanced_scraper import HititbetAdvancedScraper
    logger.info("✅ Gelişmiş Hititbet Scraper yüklendi")
except ImportError:
    try:
        from hititbet_websocket_scraper import HititbetWebSocketScraper as HititbetAdvancedScraper
        logger.warning("⚠️ Eski scraper kullanılıyor")
    except ImportError:
        logger.warning("⚠️ Hititbet scraper modülü bulunamadı")
        HititbetAdvancedScraper = None

# Global veri deposu
data_store = {
    "live_matches": [],
    "pre_matches": [],
    "last_update": None,
    "clients": set(),
    "previous_odds": {}  # Oran değişikliklerini takip et
}

# Hititbet Scraper instance
hititbet_scraper = None

async def initialize_hititbet_scraper():
    """Hititbet scraper'ı başlat"""
    global hititbet_scraper
    try:
        if HititbetAdvancedScraper is None:
            logger.warning("⚠️ Scraper sınıfı bulunamadı")
            return False
            
        hititbet_scraper = HititbetAdvancedScraper()
        await hititbet_scraper.initialize()
        logger.info("✅ Gelişmiş Hititbet Scraper başlatıldı (38+ bahis seçeneği)")
        return True
    except Exception as e:
        logger.warning(f"⚠️ Hititbet Scraper başlatma hatası: {e}")
        return False

async def fetch_from_hititbet():
    """Hititbet'ten gerçek veri çek"""
    global data_store, hititbet_scraper
    
    if not hititbet_scraper:
        if not await initialize_hititbet_scraper():
            # Fallback: JSON dosyalarını yükle
            load_matches_from_files()
            return
    
    try:
        live_matches = await hititbet_scraper.fetch_live_matches()
        pre_matches = await hititbet_scraper.fetch_pre_matches()
        
        # Oran değişikliklerini detektle
        for match in live_matches:
            match_id = match.get('id')
            if match_id and match_id in data_store['previous_odds']:
                match['odds_changed'] = True
                match['previous_odds'] = data_store['previous_odds'][match_id]
            
            # Yeni oranları kaydet
            data_store['previous_odds'][match_id] = match.get('odds', {})
        
        data_store['live_matches'] = live_matches
        data_store['pre_matches'] = pre_matches
        data_store['last_update'] = datetime.now().isoformat()
        
        logger.info(f"✅ Hititbet'ten {len(live_matches)} canlı + {len(pre_matches)} pre-match yüklendi")
        
        # WebSocket istemcilerine gönder
        await broadcast_to_clients()
        
    except Exception as e:
        logger.error(f"❌ Hititbet fetch hatası: {e}")
        # Fallback: JSON dosyalarını yükle
        load_matches_from_files()

def load_matches_from_files():
    """JSON dosyalarından maç verilerini yükle (Fallback)"""
    global data_store
    
    script_dir = os.path.dirname(os.path.abspath(__file__))
    live_matches_file = os.path.join(script_dir, 'live_matches.json')
    pre_matches_file = os.path.join(script_dir, 'pre_matches.json')
    
    try:
        # Live matches'i çek
        if os.path.exists(live_matches_file):
            with open(live_matches_file, 'r', encoding='utf-8') as f:
                live_data = json.load(f)
                data_store['live_matches'] = live_data.get('matches', [])
                logger.info(f"✅ {len(data_store['live_matches'])} canlı maç yüklendi")
        
        # Pre-matches'i çek
        if os.path.exists(pre_matches_file):
            with open(pre_matches_file, 'r', encoding='utf-8') as f:
                pre_data = json.load(f)
                data_store['pre_matches'] = pre_data.get('matches', [])
                logger.info(f"✅ {len(data_store['pre_matches'])} pre-match maç yüklendi")
        
        data_store['last_update'] = datetime.now().isoformat()
        
    except Exception as e:
        logger.error(f"❌ JSON dosyasını okuma hatası: {e}")

async def broadcast_to_clients(message_type="data_update"):
    """Tüm WebSocket client'lerine veri gönder"""
    if not data_store["clients"]:
        return
    
    message = {
        "type": message_type,
        "data": {
            "live_matches": data_store["live_matches"],
            "pre_matches": data_store["pre_matches"],
            "timestamp": data_store["last_update"]
        }
    }
    
    message_str = json.dumps(message, ensure_ascii=False)
    
    # Tüm client'lere gönder
    disconnected = set()
    for client_id in data_store["clients"]:
        try:
            # Note: gerçek WebSocket implementasyonunda websocket nesnesi lazım olacak
            # Bu basit bir broadcast skeleton
            logger.debug(f"Mesaj gönderildi: {client_id}")
        except Exception as e:
            logger.debug(f"Gönderim hatası {client_id}: {e}")
            disconnected.add(client_id)
    
    # Bağlantısı kopmuş client'leri çıkar
    data_store["clients"] -= disconnected

class DataHTTPHandler(BaseHTTPRequestHandler):
    """HTTP endpoint'leri ve static files'ı sunan handler"""
    
    def do_GET(self):
        """GET isteklerini işle"""
        # API endpoint'leri
        if self.path.startswith('/api/'):
            if self.path == '/api/live-matches':
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                response = {
                    "status": "success",
                    "data": data_store["live_matches"],
                    "timestamp": data_store["last_update"]
                }
                self.wfile.write(json.dumps(response, ensure_ascii=False).encode('utf-8'))
            
            elif self.path == '/api/pre-matches':
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                response = {
                    "status": "success",
                    "data": data_store["pre_matches"],
                    "timestamp": data_store["last_update"]
                }
                self.wfile.write(json.dumps(response, ensure_ascii=False).encode('utf-8'))
            
            elif self.path == '/api/all-matches':
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                response = {
                    "status": "success",
                    "live_matches": data_store["live_matches"],
                    "pre_matches": data_store["pre_matches"],
                    "timestamp": data_store["last_update"]
                }
                self.wfile.write(json.dumps(response, ensure_ascii=False).encode('utf-8'))
            
            elif self.path == '/api/health':
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                response = {
                    "status": "healthy",
                    "live_matches_count": len(data_store["live_matches"]),
                    "pre_matches_count": len(data_store["pre_matches"]),
                    "connected_clients": len(data_store["clients"])
                }
                self.wfile.write(json.dumps(response).encode())
            
            else:
                self.send_response(404)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"error": "API endpoint not found"}).encode())
        
        # Static files
        else:
            self.serve_static_file()
    
    def serve_static_file(self):
        """Static dosyaları serve et"""
        try:
            # Path'i temizle
            file_path = self.path.lstrip('/')
            
            # Boş request root'a gelmişse main.html yükle
            if not file_path or file_path == '' or file_path == '/':
                file_path = 'main.html'
            
            # Security: parent directory access engelle
            if '..' in file_path:
                self.send_response(403)
                self.send_header('Content-Type', 'text/plain')
                self.end_headers()
                self.wfile.write(b"Forbidden")
                return
            
            # Dosya yolunu oluştur
            script_dir = os.path.dirname(os.path.abspath(__file__))
            full_path = os.path.join(script_dir, file_path)
            full_path = os.path.normpath(full_path)
            
            # Security: dosya script_dir'inin altında mı kontrol et
            try:
                real_script = os.path.realpath(script_dir)
                real_full = os.path.realpath(full_path)
                if not real_full.startswith(real_script + os.sep) and real_full != real_script:
                    self.send_response(403)
                    self.send_header('Content-Type', 'text/plain')
                    self.end_headers()
                    self.wfile.write(b"Forbidden")
                    logger.warning(f"Security: Başka dizine erişim denemesi: {real_full}")
                    return
            except Exception as e:
                logger.warning(f"Path validation hatası: {e}")
            
            # Dosya var mı kontrol et
            if not os.path.isfile(full_path):
                # Dosya bulunamazsa, ana sayfa yükle (SPA fallback)
                full_path = os.path.join(script_dir, 'main.html')
                if not os.path.isfile(full_path):
                    self.send_response(404)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    self.end_headers()
                    self.wfile.write("<!DOCTYPE html><html><head><meta charset='utf-8'></head><body>404 - Dosya Bulunamadi</body></html>".encode('utf-8'))
                    logger.warning(f"404: {file_path}")
                    return
            
            # MIME type belirle
            mime_type, _ = mimetypes.guess_type(full_path)
            if mime_type is None:
                mime_type = 'application/octet-stream'
            
            # Dosyayı oku ve gönder
            with open(full_path, 'rb') as f:
                content = f.read()
            
            # Response gönder
            self.send_response(200)
            self.send_header('Content-Type', mime_type)
            self.send_header('Content-Length', len(content))
            self.send_header('Access-Control-Allow-Origin', '*')
            
            # Cache control
            if 'html' in mime_type:
                self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
            elif 'json' in mime_type or 'javascript' in mime_type:
                self.send_header('Cache-Control', 'no-cache, max-age=0')
            else:
                self.send_header('Cache-Control', 'public, max-age=3600')
            
            self.end_headers()
            self.wfile.write(content)
            
            logger.debug(f"✓ Serve: {file_path} ({mime_type})")
            
        except FileNotFoundError:
            self.send_response(404)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write("<!DOCTYPE html><html><head><meta charset='utf-8'></head><body>404 - Dosya Bulunamadi</body></html>".encode('utf-8'))
        except Exception as e:
            logger.error(f"Dosya serve etme hatası: {e}")
            self.send_response(500)
            self.send_header('Content-Type', 'text/plain')
            self.end_headers()
            self.wfile.write(f"500 - Server Error: {str(e)}".encode())
    
    def do_OPTIONS(self):
        """CORS için OPTIONS isteklerini işle"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def log_message(self, format, *args):
        """Log çıktısını kapat"""
        pass

async def periodic_reload():
    """Periyodik olarak Hititbet'ten veri çek"""
    global hititbet_scraper
    
    # Hititbet scraper'ını initialize et
    if not hititbet_scraper:
        await initialize_hititbet_scraper()
    
    while True:
        try:
            # Hititbet'ten veri çek
            if hititbet_scraper:
                await fetch_from_hititbet()
            else:
                # Scraper başlatılamazsa JSON'dan yükle
                load_matches_from_files()
            
            # 15 saniyede bir güncelle
            await asyncio.sleep(15)
        except Exception as e:
            logger.error(f"Periyodik güncelleme hatası: {e}")
            # Fallback: JSON dosyalarını yükle
            load_matches_from_files()
            await asyncio.sleep(10)

async def websocket_handler(websocket, path):
    """WebSocket client'lerini yönet"""
    client_id = id(websocket)
    data_store["clients"].add(client_id)
    logger.info(f"🔗 Yeni WebSocket client bağlandı: {client_id}")
    
    try:
        # Mevcut verileri gönder
        await websocket.send(json.dumps({
            "type": "initial_data",
            "data": {
                "live_matches": data_store["live_matches"],
                "pre_matches": data_store["pre_matches"],
            }
        }, ensure_ascii=False))
        
        # Client mesajlarını dinle
        async for message in websocket:
            try:
                msg_data = json.loads(message)
                if msg_data.get("action") == "subscribe":
                    await websocket.send(json.dumps({
                        "type": "subscribed",
                        "channels": msg_data.get("channels", [])
                    }))
            except json.JSONDecodeError:
                logger.warning(f"JSON decode hatası: {message}")
    
    except websockets.exceptions.ConnectionClosed:
        logger.info(f"🔌 Client bağlantısı kesildi: {client_id}")
    finally:
        data_store["clients"].discard(client_id)

async def run_async_server():
    """Async sunucuları çalıştır"""
    # WebSocket sunucusu
    ws_server = await websockets.serve(websocket_handler, 'localhost', 8765)
    logger.info("🔗 WebSocket sunucusu başlatıldı: ws://localhost:8765")
    
    # Periyodik reload
    reload_task = asyncio.create_task(periodic_reload())
    
    try:
        await asyncio.gather(reload_task)
    except KeyboardInterrupt:
        logger.info("Kapatılıyor...")
        ws_server.close()
        await ws_server.wait_closed()

def run_http_server():
    """HTTP sunucusunu çalıştır"""
    server = HTTPServer(('0.0.0.0', 8000), DataHTTPHandler)
    logger.info("📡 HTTP API + Static Files sunucusu başlatıldı: http://localhost:8000")
    server.serve_forever()

if __name__ == '__main__':
    # İlk yükle
    load_matches_from_files()
    
    # HTTP sunucusunu ayrı thread'te çalıştır
    http_thread = threading.Thread(target=run_http_server, daemon=True)
    http_thread.start()
    
    # Async sunucuları çalıştır
    try:
        asyncio.run(run_async_server())
    except KeyboardInterrupt:
        logger.info("Server kapatıldı")
