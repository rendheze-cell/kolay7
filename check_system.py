#!/usr/bin/env python3
import json
import urllib.request

# API'den veri çek
url = 'http://localhost:8000/api/all-matches'
with urllib.request.urlopen(url) as response:
    data = json.loads(response.read().decode())

print("\n📈 SİSTEM DURUM RAPORU")
print("═" * 60)

# Canlı maçlar
live = data.get('live_matches', [])
print(f"\n🔴 CANLI MAÇLAR ({len(live)} maç)")
print("─" * 60)

if live:
    match = live[0]
    print(f"  Maç: {match.get('home_team')} vs {match.get('away_team')}")
    print(f"  Skor: {match.get('score')} | Zaman: {match.get('time')}")
    print(f"  Lig: {match.get('league')}")
    
    odds = match.get('odds', {})
    print(f"\n  📊 Bahis Seçenekleri: {len(odds)} farklı şans")
    
    # İlk 10 bahis seçeneğini göster
    print("\n  İlk 10 seçenek:")
    for i, (key, value) in enumerate(list(odds.items())[:10], 1):
        if isinstance(value, float):
            print(f"    {i:2d}. {key:20s} → {value:.2f}")

# Pre-match maçlar
pre = data.get('pre_matches', [])
print(f"\n🟠 PRE-MATCH MAÇLAR ({len(pre)} maç)")
print("─" * 60)

if pre:
    match = pre[0]
    print(f"  Maç: {match.get('home_team')} vs {match.get('away_team')}")
    print(f"  Lig: {match.get('league')}")
    
    odds = match.get('odds', {})
    print(f"\n  📊 Bahis Seçenekleri: {len(odds)} farklı şans")
    
    # İlk 10 bahis seçeneğini göster
    print("\n  İlk 10 seçenek:")
    for i, (key, value) in enumerate(list(odds.items())[:10], 1):
        if isinstance(value, float):
            print(f"    {i:2d}. {key:20s} → {value:.2f}")

print("\n" + "═" * 60)
print("\n✅ Sistem hazır! Erişim adresleri:")
print("   🖥️  Lokal  → http://localhost:8000")
print("   🌐 Publik → https://4e9d-161-156-165-80.ngrok-free.app")
print("\n")
