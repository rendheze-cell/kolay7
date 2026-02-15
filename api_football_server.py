#!/usr/bin/env python3
"""
API-Football proxy (FastAPI)
- Keeps the API key server-side
- Filters to selected leagues
- Caches responses to stay under 100 req/day
"""
import os
import time
import asyncio
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
API_KEY = os.getenv("API_FOOTBALL_KEY")
BASE_URL = "https://v3.football.api-sports.io"
# API-Football uses season as a year (e.g., 2025). Default to 2026 per user.
API_SEASON = int(os.getenv("API_FOOTBALL_SEASON", "2026"))
# Cache TTL chosen to keep <100 upstream calls/day even with 2 upstream hits/refresh.
CACHE_TTL_SECONDS = int(os.getenv("API_FOOTBALL_CACHE_SECONDS", "1800"))  # 30 minutes
# Bookmaker id 1 = Bet365 (common, stable). Adjust if needed.
BOOKMAKER_ID = int(os.getenv("API_FOOTBALL_BOOKMAKER_ID", "1"))
# Static dir and listen port so we can serve frontend + API from one process.
STATIC_DIR = os.getenv("STATIC_DIR", ".")
LISTEN_PORT = int(os.getenv("PORT", "8000"))
# Allowed league ids (API-Football).
ALLOWED_LEAGUE_IDS: List[int] = [
    203,  # Turkey - Super Lig
    204,  # Turkey - 1. Lig
    39,   # England - Premier League
    140,  # Spain - La Liga
    135,  # Italy - Serie A
    78,   # Germany - Bundesliga
    61,   # France - Ligue 1
    2,    # UEFA Champions League
    3,    # UEFA Europa League
]

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(title="API-Football Proxy", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"]
    ,allow_headers=["*"]
)

# ---------------------------------------------------------------------------
# Cache store
# ---------------------------------------------------------------------------
class CacheEntry:
    def __init__(self):
        self.data: Optional[Dict] = None
        self.timestamp: float = 0.0

    def is_valid(self) -> bool:
        return self.data is not None and (time.time() - self.timestamp) < CACHE_TTL_SECONDS

    def set(self, data: Dict):
        self.data = data
        self.timestamp = time.time()

all_matches_cache = CacheEntry()

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
async def fetch_json(client: httpx.AsyncClient, path: str, params: Dict) -> Dict:
    if not API_KEY:
        raise HTTPException(status_code=500, detail="API key not configured")

    headers = {"x-apisports-key": API_KEY}
    url = f"{BASE_URL}{path}"
    resp = await client.get(url, params=params, headers=headers, timeout=30.0)
    if resp.status_code == 429:
        raise HTTPException(status_code=429, detail="API rate limit hit")
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)
    data = resp.json()
    return data.get("response", [])


def filter_leagues(items: List[Dict]) -> List[Dict]:
    return [item for item in items if item.get("league", {}).get("id") in ALLOWED_LEAGUE_IDS]


def extract_score(fixture: Dict) -> Tuple[str, str]:
    goals = fixture.get("goals", {})
    home = goals.get("home")
    away = goals.get("away")
    if home is None or away is None:
        return "-", "-"
    return str(home), str(away)


def extract_match_time(fixture: Dict) -> Tuple[str, str, str]:
    status = fixture.get("fixture", {}).get("status", {}) or fixture.get("status", {})
    short = status.get("short")
    elapsed = status.get("elapsed")
    date_iso = fixture.get("fixture", {}).get("date") or fixture.get("date")
    minute = f"{elapsed}'" if elapsed is not None else ""
    period = short or ""
    time_str = "CANLI" if short in {"1H", "2H", "ET", "P", "BT", "HT", "FT"} else (date_iso[11:16] if date_iso else "")
    return time_str, date_iso[:10] if date_iso else "", minute + period


def extract_odds(odds_item: Dict) -> Dict:
    # odds_item structure: fixture, league, teams, update, bookmakers[]
    bookmakers = odds_item.get("bookmakers", [])
    odds = {}
    
    for bm in bookmakers:
        bets = bm.get("bets", [])
        for bet in bets:
            name = bet.get("name", "").lower()
            values = bet.get("values", [])
            
            # Match winner (1X2)
            if "match winner" in name or "1x2" in name:
                for val in values:
                    vname = val.get("value", "").lower()
                    odd = float(val.get("odd")) if val.get("odd") not in (None, "") else None
                    if odd is None:
                        continue
                    if vname in {"home", "1"}:
                        odds["1"] = odd
                    elif vname in {"draw", "x"}:
                        odds["X"] = odd
                    elif vname in {"away", "2"}:
                        odds["2"] = odd
            
            # Double chance
            elif "double chance" in name:
                for val in values:
                    vname = val.get("value", "").upper()
                    odd = float(val.get("odd")) if val.get("odd") not in (None, "") else None
                    if odd is None:
                        continue
                    if vname == "1X":
                        odds["1X"] = odd
                    elif vname == "12":
                        odds["12"] = odd
                    elif vname == "X2":
                        odds["X2"] = odd
            
            # Over/Under - Tüm varyasyonlar
            elif "over/under" in name or "goals over/under" in name:
                for val in values:
                    vname = val.get("value", "").lower()
                    odd = float(val.get("odd")) if val.get("odd") not in (None, "") else None
                    if odd is None:
                        continue
                    
                    # 0.5
                    if "over 0.5" in vname:
                        odds["over_0_5"] = odd
                    elif "under 0.5" in vname:
                        odds["under_0_5"] = odd
                    # 1.5
                    elif "over 1.5" in vname:
                        odds["over_1_5"] = odd
                    elif "under 1.5" in vname:
                        odds["under_1_5"] = odd
                    # 2.5
                    elif "over 2.5" in vname:
                        odds["over_2_5"] = odd
                    elif "under 2.5" in vname:
                        odds["under_2_5"] = odd
                    # 3.5
                    elif "over 3.5" in vname:
                        odds["over_3_5"] = odd
                    elif "under 3.5" in vname:
                        odds["under_3_5"] = odd
                    # 4.5
                    elif "over 4.5" in vname:
                        odds["over_4_5"] = odd
                    elif "under 4.5" in vname:
                        odds["under_4_5"] = odd
                    # 5.5
                    elif "over 5.5" in vname:
                        odds["over_5_5"] = odd
                    elif "under 5.5" in vname:
                        odds["under_5_5"] = odd
            
            # Both Teams Score (İki Takım Gol Atar)
            elif "both teams score" in name or "btts" in name or "gg/ng" in name:
                for val in values:
                    vname = val.get("value", "").lower()
                    odd = float(val.get("odd")) if val.get("odd") not in (None, "") else None
                    if odd is None:
                        continue
                    if "yes" in vname or "gg" in vname:
                        odds["both_score_yes"] = odd
                    elif "no" in vname or "ng" in vname:
                        odds["both_score_no"] = odd
            
            # Halftime/Fulltime
            elif "halftime/fulltime" in name or "ht/ft" in name:
                for val in values:
                    vname = val.get("value", "").upper()
                    odd = float(val.get("odd")) if val.get("odd") not in (None, "") else None
                    if odd is None:
                        continue
                    ht_ft_map = {
                        "1/1": "ht_ft_1_1", "1/X": "ht_ft_1_X", "1/2": "ht_ft_1_2",
                        "X/1": "ht_ft_X_1", "X/X": "ht_ft_X_X", "X/2": "ht_ft_X_2",
                        "2/1": "ht_ft_2_1", "2/X": "ht_ft_2_X", "2/2": "ht_ft_2_2",
                    }
                    if vname in ht_ft_map:
                        odds[ht_ft_map[vname]] = odd
            
            # Odd/Even
            elif "odd/even" in name:
                for val in values:
                    vname = val.get("value", "").lower()
                    odd = float(val.get("odd")) if val.get("odd") not in (None, "") else None
                    if odd is None:
                        continue
                    if "odd" in vname:
                        odds["odd"] = odd
                    elif "even" in vname:
                        odds["even"] = odd
    
    return odds


def normalize_odds_item(item: Dict) -> Dict:
    fixture = item.get("fixture", {})
    teams = item.get("teams", {})
    league = item.get("league", {})

    time_str, date_str, minute_period = extract_match_time(item)
    home_score, away_score = extract_score(fixture)

    odds = extract_odds(item)

    return {
        "id": str(fixture.get("id")),
        "time": time_str,
        "date": date_str,
        "home_team": teams.get("home", {}).get("name", ""),
        "away_team": teams.get("away", {}).get("name", ""),
        "league": f"{league.get('country', '')} - {league.get('name', '')}",
        "score": f"{home_score}-{away_score}",
        "minute": minute_period,
        "period": fixture.get("status", {}).get("short", ""),
        "odds": odds,
    }


async def fetch_live_and_pre_matches() -> Dict:
    from datetime import timedelta
    
    today = datetime.now(timezone.utc).date()
    end_date = today + timedelta(days=7)  # 7 günlük aralık
    
    today_str = today.isoformat()
    end_date_str = end_date.isoformat()
    
    async with httpx.AsyncClient() as client:
        # Live odds (canlı maçlar)
        live_raw = await fetch_json(
            client,
            "/odds/live",
            {
                "bookmaker": BOOKMAKER_ID,
            },
        )
        live_filtered = filter_leagues(live_raw)
        live_matches = [normalize_odds_item(item) for item in live_filtered]

        # 7 günlük pre-match için fixtures endpoint kullanarak maç listesi al
        all_pre_matches = []
        
        # Her lig için fixtures çek
        for league_id in ALLOWED_LEAGUE_IDS:
            fixtures_raw = await fetch_json(
                client,
                "/fixtures",
                {
                    "league": league_id,
                    "season": API_SEASON,
                    "from": today_str,
                    "to": end_date_str,
                },
            )
            
            # Her fixture için odds çek
            for fixture in fixtures_raw:
                fixture_id = fixture.get("fixture", {}).get("id")
                if not fixture_id:
                    continue
                
                try:
                    # Bu fixture için odds çek
                    odds_raw = await fetch_json(
                        client,
                        "/odds",
                        {
                            "fixture": fixture_id,
                            "bookmaker": BOOKMAKER_ID,
                        },
                    )
                    
                    if odds_raw:
                        # İlk odds verisini al (her fixture için genelde bir kayıt)
                        odds_item = odds_raw[0] if isinstance(odds_raw, list) else odds_raw
                        normalized = normalize_odds_item(odds_item)
                        all_pre_matches.append(normalized)
                except Exception as e:
                    # Odds bulunamazsa fixture'ı base bilgileriyle ekle
                    print(f"Odds not found for fixture {fixture_id}: {e}")
                    teams = fixture.get("teams", {})
                    league = fixture.get("league", {})
                    time_str, date_str, minute_period = extract_match_time(fixture)
                    
                    all_pre_matches.append({
                        "id": str(fixture_id),
                        "time": time_str,
                        "date": date_str,
                        "home_team": teams.get("home", {}).get("name", ""),
                        "away_team": teams.get("away", {}).get("name", ""),
                        "league": f"{league.get('country', '')} - {league.get('name', '')}",
                        "score": "-:-",
                        "minute": "",
                        "period": "",
                        "odds": {},  # Boş odds
                    })

        return {
            "status": "success",
            "live_matches": live_matches,
            "pre_matches": all_pre_matches,
            "cache_ttl_seconds": CACHE_TTL_SECONDS,
            "last_update": datetime.utcnow().isoformat() + "Z",
            "date_range": {
                "from": today_str,
                "to": end_date_str
            }
        }


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health():
    return {"status": "ok", "cache_ttl_seconds": CACHE_TTL_SECONDS}


@app.get("/api/all-matches")
async def all_matches():
    # Serve from cache if valid
    if all_matches_cache.is_valid():
        return JSONResponse(content=all_matches_cache.data)

    data = await fetch_live_and_pre_matches()
    all_matches_cache.set(data)
    return JSONResponse(content=data)

# Serve static files (HTML/JS/CSS) so the same origin can hit /api/* without CORS issues.
app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")


# ---------------------------------------------------------------------------
# Entrypoint
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn

    uvicorn.run("api_football_server:app", host="0.0.0.0", port=LISTEN_PORT, reload=False)


# ---------------------------------------------------------------------------
# Entrypoint
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn

    uvicorn.run("api_football_server:app", host="0.0.0.0", port=LISTEN_PORT, reload=False)
