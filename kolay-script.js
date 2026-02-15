// Global Variables
let currentSport = 'futbol';
let currentFilter = 'all';
let currentView = 'grid';
let betSlip = [];
let totalOdds = 1.0;
let matchesData = window.matchesData || {};

// Initialize App
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    loadMatches();
    setupEventListeners();
});

function initializeApp() {
    // Set initial sport counts
    updateSportCounts();
    
    // Load popular matches
    loadPopularMatches();
    
    // Setup user menu toggle
    setupUserMenu();
    
    console.log('🚀 Trust40 App Initialized');
}

function setupEventListeners() {
    // User menu toggle
    document.querySelector('.user-btn').addEventListener('click', function(e) {
        e.stopPropagation();
        const dropdown = document.querySelector('.user-dropdown');
        dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', function() {
        document.querySelector('.user-dropdown').style.display = 'none';
    });

    // Stake amount calculation
    const stakeInput = document.getElementById('stakeAmount');
    if (stakeInput) {
        stakeInput.addEventListener('input', calculatePotentialWin);
    }
}

function setupUserMenu() {
    const userBtn = document.querySelector('.user-btn');
    const dropdown = document.querySelector('.user-dropdown');
    
    userBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
    });
}

// Sport Selection
function selectSport(sport) {
    console.log('🏈 Sport selected:', sport);
    currentSport = sport;
    
    // Update active state
    document.querySelectorAll('.quick-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.closest('.quick-item').classList.add('active');
    
    // Update breadcrumb
    document.getElementById('currentSportName').textContent = capitalizeFirst(sport);
    
    // Load matches for selected sport
    loadMatches();
}

function updateSportCounts() {
    if (!matchesData) return;
    
    Object.keys(matchesData).forEach(sport => {
        const countElement = document.getElementById(sport + '-count');
        if (countElement && matchesData[sport]) {
            countElement.textContent = matchesData[sport].length;
        }
    });
    
    // Update total matches
    const total = Object.values(matchesData).reduce((sum, matches) => sum + (matches ? matches.length : 0), 0);
    const totalElement = document.getElementById('totalMatches');
    if (totalElement) {
        totalElement.textContent = total;
    }
    
    // Update live count
    const liveCount = Object.values(matchesData).reduce((sum, matches) => {
        if (!matches) return sum;
        return sum + matches.filter(match => match.time === 'CANLI').length;
    }, 0);
    const liveElement = document.getElementById('liveCount');
    if (liveElement) {
        liveElement.textContent = liveCount;
    }
}

// Filter Functions
function applyFilter(filterType) {
    console.log('🔍 Applying filter:', filterType);
    currentFilter = filterType;
    
    // Update active filter tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.classList.add('active');
    
    loadMatches();
}

function setView(viewType) {
    currentView = viewType;
    
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    const container = document.getElementById('matchesContainer');
    container.className = 'matches-container ' + viewType + '-view';
    
    loadMatches();
}

function sortMatches(criteria) {
    console.log('📊 Sorting by:', criteria);
    loadMatches();
}

function searchMatches(query) {
    console.log('🔎 Searching:', query);
    if (query.length < 2) {
        loadMatches();
        return;
    }
    
    const filteredMatches = getFilteredMatches().filter(match => 
        match.homeTeam.toLowerCase().includes(query.toLowerCase()) ||
        match.awayTeam.toLowerCase().includes(query.toLowerCase()) ||
        match.league.toLowerCase().includes(query.toLowerCase())
    );
    
    displayMatches(filteredMatches);
}

// Match Loading and Display
function loadMatches() {
    const container = document.getElementById('matchesContainer');
    container.innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <span>Maçlar yükleniyor...</span>
        </div>
    `;
    
    setTimeout(() => {
        const matches = getFilteredMatches();
        displayMatches(matches);
    }, 800);
}

function getFilteredMatches() {
    if (!matchesData[currentSport]) {
        return [];
    }
    
    let matches = [...matchesData[currentSport]];
    
    switch(currentFilter) {
        case 'live':
            matches = matches.filter(match => match.time === 'CANLI');
            break;
        case 'today':
            const today = new Date().toLocaleDateString('tr-TR', { weekday: 'short' });
            matches = matches.filter(match => 
                match.time.includes(today) || match.time === 'CANLI'
            );
            break;
        case 'tomorrow':
            const tomorrow = new Date(Date.now() + 86400000).toLocaleDateString('tr-TR', { weekday: 'short' });
            matches = matches.filter(match => match.time.includes(tomorrow));
            break;
        case 'favorites':
            matches = matches.filter(match => match.isFavorite);
            break;
        default:
            break;
    }
    
    return matches;
}

function displayMatches(matches) {
    const container = document.getElementById('matchesContainer');
    
    if (!matches || matches.length === 0) {
        container.innerHTML = `
            <div class="no-matches">
                <i class="fas fa-search"></i>
                <h3>Bu filtre için maç bulunamadı</h3>
                <p>Lütfen farklı bir filtre deneyin</p>
            </div>
        `;
        return;
    }
    
    // Group by league
    const leagueGroups = {};
    matches.forEach(match => {
        if (!leagueGroups[match.league]) {
            leagueGroups[match.league] = [];
        }
        leagueGroups[match.league].push(match);
    });
    
    let html = '';
    Object.entries(leagueGroups).forEach(([league, leagueMatches]) => {
        html += renderLeagueSection(league, leagueMatches);
    });
    
    container.innerHTML = html;
    console.log('✅ Matches loaded:', matches.length);
}

function renderLeagueSection(league, matches) {
    return `
        <div class="league-section">
            <div class="league-header" onclick="toggleLeague(this)">
                <div class="league-info">
                    <div class="league-flag">${getLeagueFlag(league)}</div>
                    <h3 class="league-name">${league}</h3>
                    <span class="league-count">${matches.length} Maç</span>
                </div>
                <button class="toggle-btn">−</button>
            </div>
            <div class="matches-list">
                ${matches.map(match => renderMatchCard(match)).join('')}
            </div>
        </div>
    `;
}

function renderMatchCard(match) {
    const matchId = generateMatchId();
    const isLive = match.time === 'CANLI';
    
    return `
        <div class="match-card" data-match-id="${matchId}">
            <div class="match-time">
                <span class="match-status ${isLive ? 'live' : ''}">${match.time}</span>
            </div>
            <div class="match-info">
                <div class="teams">
                    <div class="team home-team">
                        <span class="team-name">${match.homeTeam}</span>
                    </div>
                    <div class="vs">VS</div>
                    <div class="team away-team">
                        <span class="team-name">${match.awayTeam}</span>
                    </div>
                </div>
            </div>
            <div class="match-odds">
                <button class="odds-btn" onclick="addToBetSlip('${match.homeTeam}', '1', ${match.odds1}, '${matchId}')">
                    <span class="odds-label">1</span>
                    <span class="odds-value">${match.odds1}</span>
                </button>
                <button class="odds-btn" onclick="addToBetSlip('Beraberlik', 'X', ${match.oddsX}, '${matchId}')">
                    <span class="odds-label">X</span>
                    <span class="odds-value">${match.oddsX}</span>
                </button>
                <button class="odds-btn" onclick="addToBetSlip('${match.awayTeam}', '2', ${match.odds2}, '${matchId}')">
                    <span class="odds-label">2</span>
                    <span class="odds-value">${match.odds2}</span>
                </button>
                <button class="more-btn" onclick="showMatchDetails('${matchId}', '${match.homeTeam}', '${match.awayTeam}')">
                    +449
                </button>
            </div>
        </div>
    `;
}

function toggleLeague(headerElement) {
    const matchesList = headerElement.nextElementSibling;
    const toggleBtn = headerElement.querySelector('.toggle-btn');
    
    if (matchesList.style.display === 'none') {
        matchesList.style.display = 'block';
        toggleBtn.textContent = '−';
    } else {
        matchesList.style.display = 'none';
        toggleBtn.textContent = '+';
    }
}

// Bet Slip Functions
function addToBetSlip(team, outcome, odds, matchId) {
    const existingBetIndex = betSlip.findIndex(bet => bet.matchId === matchId);
    
    const bet = {
        id: Date.now(),
        matchId: matchId,
        team: team,
        outcome: outcome,
        odds: parseFloat(odds),
        stake: 0
    };
    
    if (existingBetIndex !== -1) {
        betSlip[existingBetIndex] = bet;
    } else {
        betSlip.push(bet);
    }
    
    updateBetSlip();
    
    // Flash feedback
    event.target.style.background = '#4fd1c7';
    setTimeout(() => {
        event.target.style.background = '';
    }, 200);
    
    console.log('🎯 Bet added:', bet);
}

function updateBetSlip() {
    const slipContent = document.getElementById('betSlipContent');
    const slipFooter = document.getElementById('slipFooter');
    const betCount = document.getElementById('betCount');
    
    betCount.textContent = betSlip.length;
    
    if (betSlip.length === 0) {
        slipContent.innerHTML = `
            <div class="empty-slip">
                <i class="fas fa-ticket-alt"></i>
                <p>Bahis seçiniz</p>
            </div>
        `;
        slipFooter.style.display = 'none';
        return;
    }
    
    slipFooter.style.display = 'block';
    
    let html = '';
    betSlip.forEach((bet, index) => {
        html += `
            <div class="bet-item">
                <div class="bet-header">
                    <span class="bet-team">${bet.team}</span>
                    <button class="remove-bet" onclick="removeBet(${index})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="bet-details">
                    <span class="bet-outcome">${bet.outcome}</span>
                    <span class="bet-odds">${bet.odds}</span>
                </div>
            </div>
        `;
    });
    
    slipContent.innerHTML = html;
    
    // Calculate total odds
    totalOdds = betSlip.reduce((total, bet) => total * bet.odds, 1);
    document.getElementById('totalOdds').textContent = totalOdds.toFixed(2);
    
    calculatePotentialWin();
}

function removeBet(index) {
    betSlip.splice(index, 1);
    updateBetSlip();
}

function calculatePotentialWin() {
    const stakeAmount = parseFloat(document.getElementById('stakeAmount').value) || 0;
    const potentialWin = stakeAmount * totalOdds;
    document.getElementById('potentialWin').textContent = '₺' + potentialWin.toFixed(2);
}

function setQuickStake(amount) {
    document.getElementById('stakeAmount').value = amount;
    calculatePotentialWin();
}

function placeBets() {
    const stakeAmount = parseFloat(document.getElementById('stakeAmount').value);
    
    if (!stakeAmount || stakeAmount < 5) {
        alert('Minimum bahis tutarı 5 TL olmalıdır.');
        return;
    }
    
    if (betSlip.length === 0) {
        alert('Lütfen en az bir bahis seçin.');
        return;
    }
    
    // Simulate bet placing
    const totalStake = stakeAmount;
    const potentialWin = totalStake * totalOdds;
    
    const confirmation = confirm(`
        Bahis Onayı
        
        Toplam Oran: ${totalOdds.toFixed(2)}
        Bahis Tutarı: ₺${totalStake.toFixed(2)}
        Potansiyel Kazanç: ₺${potentialWin.toFixed(2)}
        
        Bahsi onaylıyor musunuz?
    `);
    
    if (confirmation) {
        // Clear bet slip
        betSlip = [];
        updateBetSlip();
        
        // Reset stake
        document.getElementById('stakeAmount').value = '';
        
        // Show success message
        showSuccessMessage('Bahsiniz başarıyla alındı! Referans No: TR' + Date.now());
        
        // Update balance (simulation)
        updateBalance(-totalStake);
    }
}

function showSuccessMessage(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.innerHTML = `
        <div class="success-content">
            <i class="fas fa-check-circle"></i>
            <p>${message}</p>
        </div>
    `;
    successDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #4fd1c7, #2d6a6f);
        color: white;
        padding: 30px;
        border-radius: 10px;
        z-index: 10001;
        text-align: center;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    `;
    
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.remove();
    }, 3000);
}

function updateBalance(amount) {
    const balanceElement = document.querySelector('.balance-amount');
    const currentBalance = parseFloat(balanceElement.textContent.replace('₺', '').replace(',', ''));
    const newBalance = currentBalance + amount;
    balanceElement.textContent = '₺' + newBalance.toFixed(2);
}

// Match Details Modal
function showMatchDetails(matchId, homeTeam, awayTeam) {
    const modal = document.getElementById('matchModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    
    modalTitle.textContent = `${homeTeam} vs ${awayTeam} - Detaylar`;
    
    modalBody.innerHTML = generateMatchDetailsContent(homeTeam, awayTeam);
    
    modal.style.display = 'flex';
}

function generateMatchDetailsContent(homeTeam, awayTeam) {
    const markets = [
        {
            title: "Maç Sonucu",
            options: [
                { name: "1", odds: "2.15" },
                { name: "X", odds: "3.20" },
                { name: "2", odds: "3.45" }
            ]
        },
        {
            title: "Alt/Üst 2.5 Gol",
            options: [
                { name: "Alt 2.5", odds: "1.85" },
                { name: "Üst 2.5", odds: "1.95" }
            ]
        },
        {
            title: "Çifte Şans",
            options: [
                { name: "1X", odds: "1.35" },
                { name: "12", odds: "1.28" },
                { name: "X2", odds: "1.85" }
            ]
        },
        {
            title: "Her İki Takım Gol Atar",
            options: [
                { name: "Evet", odds: "1.75" },
                { name: "Hayır", odds: "2.05" }
            ]
        },
        {
            title: "İlk Yarı Sonucu",
            options: [
                { name: "1", odds: "2.85" },
                { name: "X", odds: "2.10" },
                { name: "2", odds: "4.20" }
            ]
        }
    ];
    
    let html = '<div class="markets-grid">';
    
    markets.forEach(market => {
        html += `
            <div class="market-section">
                <h4>${market.title}</h4>
                <div class="market-options">
        `;
        
        market.options.forEach(option => {
            html += `
                <button class="market-option" onclick="addToBetSlip('${option.name}', '${option.name}', ${option.odds}, 'modal-${Date.now()}')">
                    <span>${option.name}</span>
                    <strong>${option.odds}</strong>
                </button>
            `;
        });
        
        html += '</div></div>';
    });
    
    html += '</div>';
    return html;
}

function closeModal() {
    document.getElementById('matchModal').style.display = 'none';
}

// Load Popular Matches
function loadPopularMatches() {
    const container = document.getElementById('popularMatches');
    if (!container) return;
    
    // Get some random popular matches
    const allMatches = Object.values(matchesData).flat();
    const popular = allMatches.slice(0, 3);
    
    let html = '';
    popular.forEach(match => {
        html += `
            <div class="popular-match">
                <div class="popular-teams">
                    ${match.homeTeam} vs ${match.awayTeam}
                </div>
                <div class="popular-odds">
                    <span>${match.odds1}</span>
                    <span>${match.oddsX}</span>
                    <span>${match.odds2}</span>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// User Functions
function logout() {
    localStorage.clear();
    window.location.href = 'index.html';
}

// Helper Functions
function generateMatchId() {
    return Math.random().toString(36).substr(2, 9);
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function getLeagueFlag(league) {
    const flags = {
        'Süper Lig': '🇹🇷',
        'Premier League': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
        'La Liga': '🇪🇸',
        'Serie A': '🇮🇹',
        'Bundesliga': '🇩🇪',
        'Ligue 1': '🇫🇷',
        'NBA': '🇺🇸',
        'EuroLeague': '🏆',
        'ATP': '🎾',
        'WTA': '🎾'
    };
    
    return flags[league] || '⚽';
}

// CSS for bet slip items
const betSlipStyles = `
<style>
.bet-item {
    background: rgba(255, 255, 255, 0.05);
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 10px;
    border: 1px solid rgba(255, 255, 255, 0.1);
}

.bet-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}

.bet-team {
    font-weight: 600;
    color: #4fd1c7;
}

.remove-bet {
    background: transparent;
    border: none;
    color: #ff6b6b;
    cursor: pointer;
    padding: 2px;
    border-radius: 4px;
}

.remove-bet:hover {
    background: rgba(255, 107, 107, 0.2);
}

.bet-details {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
}

.bet-outcome {
    color: #a8a8a8;
}

.bet-odds {
    color: #4fd1c7;
    font-weight: 700;
}

.market-section {
    background: rgba(255, 255, 255, 0.05);
    border-radius: 8px;
    padding: 15px;
    margin-bottom: 15px;
}

.market-section h4 {
    color: #4fd1c7;
    margin-bottom: 10px;
    font-size: 14px;
}

.market-options {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}

.market-option {
    background: linear-gradient(135deg, #2d4059, #1e3050);
    border: 1px solid rgba(79, 209, 199, 0.3);
    color: white;
    padding: 8px 12px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 60px;
}

.market-option:hover {
    background: #4fd1c7;
    color: #0f0f23;
}

.markets-grid {
    padding: 20px 0;
}

.no-matches {
    text-align: center;
    padding: 50px 20px;
    color: #a8a8a8;
}

.no-matches i {
    font-size: 48px;
    margin-bottom: 20px;
    color: #4fd1c7;
    opacity: 0.5;
}

.popular-match {
    background: rgba(255, 255, 255, 0.05);
    border-radius: 6px;
    padding: 10px;
    margin-bottom: 8px;
    border: 1px solid rgba(255, 255, 255, 0.1);
}

.popular-teams {
    font-size: 12px;
    margin-bottom: 5px;
    color: white;
}

.popular-odds {
    display: flex;
    gap: 5px;
}

.popular-odds span {
    background: #4fd1c7;
    color: #0f0f23;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 600;
}
</style>
`;

// Add styles to head
document.head.insertAdjacentHTML('beforeend', betSlipStyles);

console.log('🎯 Trust40 kolay40 style loaded successfully!');