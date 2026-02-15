#!/usr/bin/env python3
"""
HTTP Endpoint - Maç verilerini yenile
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
import subprocess
import json
import os

class RefreshHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path == '/refresh-matches':
            try:
                # Scraper'ı çalıştır
                os.chdir('/root/Trust40')
                result = subprocess.run(['python3', 'scraper.py'], 
                                     capture_output=True, text=True)
                
                if result.returncode == 0:
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/json')
                    self.send_header('Access-Control-Allow-Origin', '*')
                    self.end_headers()
                    response = {'status': 'success', 'message': 'Maçlar güncellendi'}
                    self.wfile.write(json.dumps(response).encode())
                else:
                    self.send_response(500)
                    self.end_headers()
                    
            except Exception as e:
                self.send_response(500)
                self.end_headers()
        else:
            self.send_response(404)
            self.end_headers()
    
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

if __name__ == '__main__':
    server = HTTPServer(('localhost', 8002), RefreshHandler)
    print('🚀 Refresh API server başlatıldı: http://localhost:8002')
    server.serve_forever()