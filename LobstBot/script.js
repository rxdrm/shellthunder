// --- Game State ---
let balance = 0; // Starts at 0 until connected
let stakedBalance = 0; // New Staking State

// --- Staking Logic ---
window.openStakingModal = function () {
    if (!isConnected) { alert("Please Connect Wallet first."); return; }
    document.getElementById('staking-modal').classList.remove('hidden');
    document.getElementById('modal-wallet-bal').innerText = balance;
    document.getElementById('modal-staked-bal').innerText = stakedBalance;
}

window.closeStakingModal = function () {
    document.getElementById('staking-modal').classList.add('hidden');
}

window.submitStake = function () {
    const input = document.getElementById('stake-input-val');
    const amount = parseInt(input.value);

    if (!amount || amount <= 0) { alert("Invalid amount."); return; }
    if (amount > balance) { alert("Insufficient funds."); return; }

    // Execute Stake
    updateBalance(-amount);
    stakedBalance += amount;

    // Update UI
    document.getElementById('modal-wallet-bal').innerText = balance;
    document.getElementById('modal-staked-bal').innerText = stakedBalance;
    input.value = "";

    addLog(`STAKED ${amount} $THUNDER LOCKED IN VAULT`, "system");
    alert(`Successfully Staked ${amount} $THUNDER!`);
    closeStakingModal();
}
// --- Configuration ---
const IS_DEV_ENV = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

let epochDuration = 30;
// Calculate "Live" Epoch based on timestamp (Genesis Block simulation)
// Starts from a fixed past date so the number is large and consistent.
const genesisTimestamp = 1770333400000; // Feb 6 2026 (Network Launch)
let currentEpoch = Math.floor((Date.now() - genesisTimestamp) / (epochDuration * 1000));
if (currentEpoch < 1) currentEpoch = 1; // Ensure it starts at 1
let timeRemaining = epochDuration - Math.floor((Date.now() / 1000) % epochDuration);

let activeBet = null;
let isProcessing = false;
let isConnected = false;
let userAddress = null;

// Update UI immediately with calculated values
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('epoch-val').innerText = `#${currentEpoch}`;
    document.getElementById('timer-display').innerText = `00:${timeRemaining < 10 ? '0' + timeRemaining : timeRemaining}`;
});

// --- Elements ---
const balanceEl = document.getElementById('wallet-balance');
const balanceContainer = document.getElementById('wallet-balance-container');
const connectBtn = document.getElementById('connect-btn');
const gameLock = document.getElementById('game-lock');
const timerEl = document.getElementById('timer-display');
const feedDisplay = document.getElementById('feed-display');
const epochEl = document.getElementById('epoch-val');
const voltageEl = document.getElementById('voltage-val');
const betStatusEl = document.getElementById('bet-status');

// --- Helper Functions ---
function addLog(text, type = 'normal') {
    const entry = document.createElement('div');
    entry.className = `feed-entry ${type}`;
    const time = new Date().toLocaleTimeString('en-US', { hour12: false });
    entry.innerText = `[${time}] ${text}`;
    feedDisplay.appendChild(entry);
    feedDisplay.scrollTop = feedDisplay.scrollHeight;
}

function updateBalance(amount) {
    balance += amount;
    balanceEl.innerText = balance;
    balanceEl.style.textShadow = amount > 0 ? "0 0 20px #00ff00" : "0 0 20px #ff0000";
    setTimeout(() => balanceEl.style.textShadow = "", 500);
}

// --- Web3 Connection Logic ---
async function connectWallet() {
    // 1. Check for MetaMask/Web3 Provider
    if (typeof window.ethereum !== 'undefined') {
        try {
            connectBtn.innerText = "CONNECTING...";
            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });

            // Optional: Request Network Switch (e.g., to Ethereum Mainnet)
            // await switchNetwork('0x1'); 

            handleLoginSuccess(accounts[0]);
        } catch (error) {
            console.error("Connection Error:", error);

            // PRODUCTION BEHAVIOR: Show Error
            if (!IS_DEV_ENV) {
                alert("Connection failed. Please unlock MetaMask and try again.");
                connectBtn.innerText = "RETRY CONNECTION []";
                return;
            }

            // DEV/LOCAL BEHAVIOR: Offer Simulation
            if (confirm("[DEV MODE DETECTED] Connection failed. Enable Simulation Mode for testing?")) {
                handleLoginSuccess("0x71C7656EC7ab88b098defB751B7401B5f6d89A21");
            } else {
                connectBtn.innerText = "CONNECT_WALLET []";
            }
        }
    } else {
        // No Provider Found
        if (!IS_DEV_ENV) {
            alert("MetaMask not found! Please install it to use ShellThunder Protocol.");
            window.open("https://metamask.io/", "_blank");
        } else {
            console.log("No Web3 Provider. Entering Simulation Mode (Dev).");
            handleLoginSuccess("0x71C7656EC7ab88b098defB751B7401B5f6d89A21");
            addLog("SIMULATION MODE ACTIVE (DEV ENV)", "warn");
        }
    }
}

function handleLoginSuccess(address) {
    isConnected = true;
    userAddress = address;

    // UI Updates
    const shortAddress = `${address.substring(0, 6)}...${address.substring(38)}`;
    connectBtn.innerText = `[CONNECTED: ${shortAddress}]`;
    connectBtn.classList.add('connected');

    balanceContainer.classList.remove('hidden');
    gameLock.style.display = 'none'; // Unlock Game

    // Give Test Credits
    balance = 1000;
    balanceEl.innerText = balance;

    addLog(`UPLINK ESTABLISHED: ${shortAddress}`, "win");
    addLog("ACCESS GRANTED. 1000 $THUNDER ALLOCATED.", "system");

    // Start Game Loop if not already running components
    betStatusEl.innerText = "IDLE";

    // Update Footer
    document.getElementById('f-status-text').innerText = "Connected";
    document.getElementById('f-status-dot').classList.add('active');
}

// Handle Account Changes (if user switches wallet in Metamask)
if (typeof window.ethereum !== 'undefined') {
    window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
            handleLoginSuccess(accounts[0]);
        } else {
            // Disconnected
            location.reload();
        }
    });
}


// --- Core Game Loop (Only runs logic, UI updates dependent on connection) ---
setInterval(() => {
    // if (!isConnected) return; // REMOVED: Valid Protocol runs globally.
    if (isProcessing) return;

    timeRemaining--;

    const secs = timeRemaining < 10 ? `0${timeRemaining}` : timeRemaining;
    timerEl.innerText = `00:${secs}`;

    if (timeRemaining === 5) {
        addLog("WARNING: DISCHARGE IMMINENT.", "warn");
        timerEl.style.color = "#ff3333";
    }

    if (timeRemaining <= 0) {
        resolveEpoch();
    }
}, 1000);

// --- Atmospheric Simulation (Runs always for ambiance) ---
setInterval(() => {
    const voltage = 800000 + Math.floor(Math.random() * 100000);
    voltageEl.innerText = `${voltage.toLocaleString()} kV`;

    if (Math.random() > 0.8) {
        const events = [
            { t: "Static buildup detected on Sector 4.", s: "normal" },
            { t: "Lightning strike nearby. Systems hold.", s: "system" },
            { t: "Network latency spike.", s: "warn" }
        ];
        const evt = events[Math.floor(Math.random() * events.length)];
        addLog(evt.t, evt.s);
    }
}, 2500);

// --- Betting Logic ---
window.placeBet = function (type) {
    if (!isConnected) { alert("Connect Wallet first!"); return; }

    if (activeBet) {
        addLog("ERROR: Bet already placed.", "critical");
        return;
    }
    if (timeRemaining < 3) {
        addLog("ERROR: Betting closed.", "critical");
        return;
    }

    const input = document.getElementById('stake-amount');
    const amount = parseInt(input.value);

    if (amount > balance) {
        addLog("INSUFFICIENT FUNDS.", "critical");
        return;
    }

    updateBalance(-amount);
    activeBet = { type, amount };
    addLog(`STAKED ${amount} $THUNDER on [${type}]`, "system");
    betStatusEl.innerText = `${type} LOCKED`;
};

// --- Epoch Resolution ---
function resolveEpoch() {
    isProcessing = true;
    timerEl.innerText = "PK...";

    setTimeout(() => {
        // 50/50 Chance Logic
        let outcome = Math.random();
        const isSurge = outcome < 0.4;
        const currentEvent = isSurge ? "MASSIVE POWER SURGE" : "SYSTEM GROUNDED SUCCESSFULLY";

        addLog(`EVENT: ${currentEvent}`, isSurge ? "critical" : "system");

        if (activeBet) {
            processBetOutcome(isSurge);
        }

        resetGame();
    }, 2000);
}

function processBetOutcome(isSurge) {
    const { type, amount } = activeBet;
    let won = false;
    let multiplier = 0;

    if (type === 'OVERCHARGE' && isSurge) {
        won = true;
        multiplier = 2.0;
    } else if (type === 'GROUND' && !isSurge) {
        won = true;
        multiplier = 1.2;
    }

    if (won) {
        const winnings = Math.floor(amount * multiplier);
        updateBalance(winnings);
        addLog(`VICTORY! Payout: ${winnings} $THUNDER`, "win");
    } else {
        addLog(`DEFEAT. Stake lost.`, "critical");
    }
}

function resetGame() {
    activeBet = null;
    betStatusEl.innerText = "IDLE";
    currentEpoch++;
    epochEl.innerText = `#${currentEpoch}`;
    timeRemaining = epochDuration;
    timerEl.style.color = "var(--text-main)";
    isProcessing = false;
}
