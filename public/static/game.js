// Game State
let gameState = {
    difficulty: null,
    playerWins: 0,
    npcWins: 0,
    isWaiting: false,
    drawTime: null,
    playerReactionTime: null,
    npcReactionTime: null,
    hasDrawn: false,
    waitStartTime: null,
    drawTimeout: null
};

// Difficulty settings (NPC reaction time in milliseconds)
const difficultySettings = {
    easy: { min: 500, max: 800, name: '初級', color: 'green' },
    medium: { min: 400, max: 700, name: '中級', color: 'yellow' },
    hard: { min: 300, max: 600, name: '上級', color: 'red' }
};

// Select difficulty
function selectDifficulty(level) {
    gameState.difficulty = level;
    gameState.playerWins = 0;
    gameState.npcWins = 0;
    
    // Update UI
    document.getElementById('difficulty-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    
    const settings = difficultySettings[level];
    document.getElementById('difficulty-display').innerHTML = `
        <i class="fas fa-star text-${settings.color}-500"></i>
        ${settings.name}
    `;
    
    updateScores();
}

// Back to menu
function backToMenu() {
    // Reset state
    gameState = {
        difficulty: null,
        playerWins: 0,
        npcWins: 0,
        isWaiting: false,
        drawTime: null,
        playerReactionTime: null,
        npcReactionTime: null,
        hasDrawn: false,
        waitStartTime: null,
        drawTimeout: null
    };
    
    // Update UI
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('difficulty-screen').classList.remove('hidden');
    
    // Clear any timeouts
    if (gameState.drawTimeout) {
        clearTimeout(gameState.drawTimeout);
    }
}

// Update scores
function updateScores() {
    document.getElementById('player-wins').textContent = `${gameState.playerWins}勝`;
    document.getElementById('npc-wins').textContent = `${gameState.npcWins}勝`;
}

// Start a new round
function startRound() {
    // Reset round state
    gameState.isWaiting = true;
    gameState.hasDrawn = false;
    gameState.playerReactionTime = null;
    gameState.npcReactionTime = null;
    
    // Hide result and show status
    document.getElementById('result-display').classList.add('hidden');
    document.getElementById('draw-signal').classList.add('hidden');
    document.getElementById('status-message').classList.remove('hidden');
    document.getElementById('status-message').innerHTML = `
        <p class="text-2xl font-bold text-gray-800 pixel-font animate-pulse">待て...</p>
        <p class="text-gray-600 mt-2">合図が出るまで待て！</p>
    `;
    
    // Update button
    document.getElementById('action-button').classList.add('hidden');
    
    // Random delay before draw (2-5 seconds)
    const waitTime = 2000 + Math.random() * 3000;
    gameState.waitStartTime = Date.now();
    
    gameState.drawTimeout = setTimeout(() => {
        showDrawSignal();
    }, waitTime);
}

// Show draw signal
function showDrawSignal() {
    gameState.hasDrawn = true;
    gameState.drawTime = Date.now();
    
    // Update UI
    document.getElementById('status-message').classList.add('hidden');
    document.getElementById('draw-signal').classList.remove('hidden');
    
    // Generate NPC reaction time based on difficulty
    const settings = difficultySettings[gameState.difficulty];
    gameState.npcReactionTime = settings.min + Math.random() * (settings.max - settings.min);
    
    // Play sound effect (optional - just visual feedback)
    document.getElementById('draw-signal').classList.add('draw-signal');
}

// Handle player action (spacebar)
function handlePlayerAction() {
    if (!gameState.isWaiting) {
        return;
    }
    
    const currentTime = Date.now();
    
    // Check if player drew too early (false start)
    if (!gameState.hasDrawn) {
        // False start - player loses
        clearTimeout(gameState.drawTimeout);
        gameState.isWaiting = false;
        gameState.npcWins++;
        
        showResult(false, true, 0, 0);
        return;
    }
    
    // Calculate player reaction time
    gameState.playerReactionTime = currentTime - gameState.drawTime;
    gameState.isWaiting = false;
    
    // Determine winner
    const playerWon = gameState.playerReactionTime < gameState.npcReactionTime;
    
    if (playerWon) {
        gameState.playerWins++;
    } else {
        gameState.npcWins++;
    }
    
    showResult(playerWon, false, gameState.playerReactionTime, gameState.npcReactionTime);
}

// Show result
function showResult(playerWon, falseStart, playerTime, npcTime) {
    // Hide other elements
    document.getElementById('draw-signal').classList.add('hidden');
    document.getElementById('status-message').classList.add('hidden');
    
    // Show result
    const resultDisplay = document.getElementById('result-display');
    resultDisplay.classList.remove('hidden');
    
    const resultIcon = document.getElementById('result-icon');
    const resultText = document.getElementById('result-text');
    const resultTimeEl = document.getElementById('result-time');
    const resultNpcTimeEl = document.getElementById('result-npc-time');
    
    if (falseStart) {
        resultIcon.innerHTML = '<i class="fas fa-times-circle text-red-500"></i>';
        resultText.innerHTML = '<span class="text-red-600">フライング！</span>';
        resultText.classList.add('shake');
        resultTimeEl.textContent = '合図より早く押してしまった！';
        resultNpcTimeEl.textContent = '';
    } else if (playerWon) {
        resultIcon.innerHTML = '<i class="fas fa-trophy text-yellow-500"></i>';
        resultText.innerHTML = '<span class="text-green-600">勝利！</span>';
        resultTimeEl.textContent = `あなたの反応時間: ${playerTime.toFixed(0)}ms`;
        resultNpcTimeEl.textContent = `NPCの反応時間: ${npcTime.toFixed(0)}ms`;
    } else {
        resultIcon.innerHTML = '<i class="fas fa-skull text-gray-500"></i>';
        resultText.innerHTML = '<span class="text-red-600">敗北...</span>';
        resultTimeEl.textContent = `あなたの反応時間: ${playerTime.toFixed(0)}ms`;
        resultNpcTimeEl.textContent = `NPCの反応時間: ${npcTime.toFixed(0)}ms`;
    }
    
    // Update scores
    updateScores();
    
    // Show next round button
    document.getElementById('action-button').classList.remove('hidden');
    document.getElementById('action-button').innerHTML = '<i class="fas fa-redo mr-2"></i>もう一度';
    
    // Remove shake animation after it completes
    setTimeout(() => {
        resultText.classList.remove('shake');
    }, 300);
}

// Keyboard event listener
document.addEventListener('keydown', (event) => {
    // Spacebar
    if (event.code === 'Space') {
        event.preventDefault();
        
        // If in difficulty selection, do nothing
        if (!gameState.difficulty) {
            return;
        }
        
        // If waiting for draw or already drawn
        if (gameState.isWaiting) {
            handlePlayerAction();
        } 
        // If game is not started and not waiting, start the round
        else if (!document.getElementById('action-button').classList.contains('hidden')) {
            startRound();
        }
    }
});

// Initialize
console.log('Quick Draw Game initialized!');
