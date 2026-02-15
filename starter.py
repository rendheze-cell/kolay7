#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Ana başlatıcı script - Tüm servisleri başlat
1. Hititbet Scraper
2. WebSocket Data Server
3. HTTP Sunucusu
4. ngrok Tunnel (opt)
"""

import subprocess
import os
import sys
import time
import signal
from pathlib import Path

# Renklendirme için
class Colors:
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    BLUE = '\033[94m'
    CYAN = '\033[96m'
    WHITE = '\033[97m'
    END = '\033[0m'

def print_status(msg, color=Colors.WHITE):
    """Renkli status mesajı"""
    print(f"{color}[{time.strftime('%H:%M:%S')}]{Colors.END} {msg}")

def check_dependencies():
    """Gerekli Python paketlerini kontrol et"""
    print_status("📦 Bağımlılıklar kontrol ediliyor...", Colors.BLUE)
    
    required_packages = {
        'websockets': 'websockets',
        'httpx': 'httpx',
        'beautifulsoup4': 'bs4',
    }
    
    missing = []
    for name, import_name in required_packages.items():
        try:
            __import__(import_name)
            print_status(f"  ✓ {name}", Colors.GREEN)
        except ImportError:
            missing.append(name)
            print_status(f"  ✗ {name}", Colors.RED)
    
    if missing:
        print_status(f"\n❌ Eksik paketler: {', '.join(missing)}", Colors.RED)
        print_status("Yükleniyor...", Colors.YELLOW)
        subprocess.run([sys.executable, '-m', 'pip', 'install'] + missing, check=False)
    else:
        print_status("✅ Tüm bağımlılıklar yüklü", Colors.GREEN)

def start_websocket_server():
    """WebSocket sunucusunu başlat"""
    print_status("🚀 WebSocket ve HTTP Sunucusu başlatılıyor...", Colors.CYAN)
    
    script_path = Path(__file__).parent / 'ws_data_server.py'
    
    if not script_path.exists():
        print_status(f"❌ Dosya bulunamadı: {script_path}", Colors.RED)
        return None
    
    try:
        process = subprocess.Popen(
            [sys.executable, str(script_path)],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1
        )
        
        # Başlatılmayı bekle
        time.sleep(2)
        
        if process.poll() is None:
            print_status("✅ Sunucu başlatıldı (PID: {})".format(process.pid), Colors.GREEN)
            return process
        else:
            stdout, stderr = process.communicate()
            print_status(f"❌ Sunucu başlatılamadı\n{stderr}", Colors.RED)
            return None
    
    except Exception as e:
        print_status(f"❌ Sunucu başlatma hatası: {e}", Colors.RED)
        return None

def test_api():
    """API'nin çalışıp çalışmadığını test et"""
    print_status("🔍 API test ediliyor...", Colors.BLUE)
    
    try:
        import httpx
        
        # Test endpoints
        endpoints = [
            'http://localhost:8000/',
            'http://localhost:8000/api/all-matches',
            'http://localhost:8000/api/health'
        ]
        
        for endpoint in endpoints:
            try:
                response = httpx.get(endpoint, timeout=5.0)
                status = "✓" if response.status_code < 400 else "✗"
                print_status(f"  {status} {endpoint} [{response.status_code}]", Colors.GREEN)
            except Exception as e:
                print_status(f"  ✗ {endpoint} [{e}]", Colors.YELLOW)
                
    except ImportError:
        print_status("  ⚠️ httpx yüklü değil, test atlanıyor", Colors.YELLOW)

def start_ngrok_tunnel():
    """ngrok tunnel başlat (opsiyonel)"""
    print_status("\n🌐 ngrok tunnel başlatılıyor...", Colors.CYAN)
    
    # ngrok yüklü mü kontrol et
    try:
        result = subprocess.run(
            ['ngrok', '--version'],
            capture_output=True,
            text=True
        )
        if result.returncode != 0:
            print_status("⚠️ ngrok kurulu değil. Kurulum için:", Colors.YELLOW)
            print_status("  https://ngrok.com/download adresine git veya:", Colors.YELLOW)
            print_status("  brew install ngrok  (macOS)", Colors.YELLOW)
            print_status("  choco install ngrok (Windows)", Colors.YELLOW)
            return None
    except FileNotFoundError:
        print_status("⚠️ ngrok bulunamadı, tunnel başlatılamıyor", Colors.YELLOW)
        return None
    
    try:
        # 8000 portuna tunnel aç
        process = subprocess.Popen(
            ['ngrok', 'http', '8000', '--subdomain=kolay724'],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        
        # Başlatılmayı bekle
        time.sleep(3)
        
        if process.poll() is None:
            print_status("✅ ngrok tunnel başlatıldı", Colors.GREEN)
            print_status("📱 Publik erişim: https://kolay724.ngrok.io", Colors.CYAN)
            return process
        else:
            print_status("⚠️ ngrok başlatılamadı", Colors.YELLOW)
            return None
    
    except Exception as e:
        print_status(f"⚠️ ngrok tunnel hatası: {e}", Colors.YELLOW)
        return None

def main():
    """Ana başlatıcı"""
    print("\n")
    print_status("╔═════════════════════════════════════════╗", Colors.CYAN)
    print_status("║   kolay724 - Bahis Sistemi Başlatıcı   ║", Colors.CYAN)
    print_status("╚═════════════════════════════════════════╝", Colors.CYAN)
    
    # Bağımlılıkları kontrol et
    check_dependencies()
    
    # Servisleri başlat
    print("\n")
    ws_process = start_websocket_server()
    
    if not ws_process:
        print_status("❌ Sistem başlatılamadı", Colors.RED)
        sys.exit(1)
    
    # API'yi test et
    print("\n")
    time.sleep(1)
    test_api()
    
    # ngrok tunnel (opsiyonel)
    print("\n")
    use_ngrok = input(f"{Colors.YELLOW}[?]{Colors.END} ngrok tunnel başlatılsın mı? (e/h): ").lower().strip()
    
    ngrok_process = None
    if use_ngrok == 'e' or use_ngrok == 'evet':
        ngrok_process = start_ngrok_tunnel()
    
    # Servisleri çalıştır
    print("\n")
    print_status("🎯 Sistem başlatıldı! Çıkmak için CTRL+C'ye basın...", Colors.GREEN)
    print_status("📱 Lokal: http://localhost:8000", Colors.CYAN)
    if ngrok_process and ngrok_process.poll() is None:
        print_status("🌐 Publik: https://kolay724.ngrok.io", Colors.CYAN)
    
    try:
        # Sunucu çıkana kadar bekle
        while ws_process.poll() is None:
            time.sleep(1)
    
    except KeyboardInterrupt:
        print_status("\n\n🛑 Sunucular kapatılıyor...", Colors.YELLOW)
        
        # Sunucuları kapat
        if ws_process:
            ws_process.terminate()
            try:
                ws_process.wait(timeout=3)
            except subprocess.TimeoutExpired:
                ws_process.kill()
        
        if ngrok_process:
            ngrok_process.terminate()
            try:
                ngrok_process.wait(timeout=3)
            except subprocess.TimeoutExpired:
                ngrok_process.kill()
        
        print_status("✅ Sistem kapatıldı", Colors.GREEN)
        sys.exit(0)

if __name__ == '__main__':
    main()
