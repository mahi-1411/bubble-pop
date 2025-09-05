const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const restartBtn = document.getElementById('restartBtn');
const startBtn = document.getElementById('startBtn');
const homeContainer = document.getElementById('home-container');
const gameContainer = document.getElementById('game-container');
const prevBtn = document.getElementById('prevBtn');
const stopBtn = document.getElementById('stopBtn');
const continueBtn = document.getElementById('continueBtn');
const levelBtn = document.getElementById('levelBtn');
const muteBtnTop = document.getElementById('muteBtnTop');
const muteIconTop = document.getElementById('muteIconTop');
const muteBtnBottom = document.getElementById('muteBtnBottom');
const muteIconBottom = document.getElementById('muteIconBottom');
const shotSound = document.getElementById('shotSound');
const celebrateSound = document.getElementById('celebrateSound');

const ROWS = 8;
const COLS = 10;
const BUBBLE_RADIUS = 24;
const COLORS = ['#ff6f91', '#6a89cc', '#f6d365', '#43e97b', '#fdc094', '#845ec2'];
let bubbles = [];
let shooter = { x: canvas.width / 2, y: canvas.height - 40, color: COLORS[0], angle: Math.PI / 2 };
let nextColor = COLORS[Math.floor(Math.random() * COLORS.length)];
let shotBubble = null;
let score = 0;
let gameOver = false;
let started = false;
let level = 1;
let paused = false;
let lastLevel = 1;
let muted = false;

function showGame() {
    homeContainer.style.display = 'none';
    gameContainer.style.display = 'flex';
    started = true;
    score = 0;
    scoreEl.textContent = 'Score: 0';
    gameOver = false;
    shooter.color = COLORS[0];
    nextColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    shotBubble = null;
    level = 1; // Always start at level 1
    initBubbles();
    draw();
    requestAnimationFrame(gameLoop);
}

if (startBtn) {
    startBtn.addEventListener('click', showGame);
}

function drawBubbles() {
    bubbles.forEach(b => {
        if (!b.popped) {
            ctx.beginPath();
            ctx.arc(b.x, b.y, BUBBLE_RADIUS, 0, Math.PI * 2);
            ctx.fillStyle = b.color;
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    });
}

function drawShooter() {
    ctx.save();
    ctx.translate(shooter.x, shooter.y);
    ctx.rotate(shooter.angle - Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -40);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    // Draw bubble to shoot
    ctx.beginPath();
    ctx.arc(shooter.x, shooter.y, BUBBLE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = shooter.color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Next bubble
    ctx.beginPath();
    ctx.arc(shooter.x + 60, shooter.y, BUBBLE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = nextColor;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBubbles();
    drawShooter();
    if (shotBubble) {
        ctx.beginPath();
        ctx.arc(shotBubble.x, shotBubble.y, BUBBLE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = shotBubble.color;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

function playSound(sound) {
    if (!muted && sound) {
        sound.currentTime = 0;
        sound.play();
    }
}

function shootBubble() {
    if (shotBubble || gameOver) return;
    shotBubble = {
        x: shooter.x,
        y: shooter.y,
        color: shooter.color,
        dx: Math.cos(shooter.angle) * 8,
        dy: Math.sin(shooter.angle) * 8
    };
    shooter.color = nextColor;
    nextColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    playSound(shotSound);
}

function updateShotBubble() {
    if (!shotBubble) return;
    shotBubble.x += shotBubble.dx;
    shotBubble.y += shotBubble.dy;
    // Bounce off walls
    if (shotBubble.x < BUBBLE_RADIUS || shotBubble.x > canvas.width - BUBBLE_RADIUS) {
        shotBubble.dx *= -1;
    }
    // Check collision with bubbles
    for (let b of bubbles) {
        if (!b.popped && dist(shotBubble, b) < BUBBLE_RADIUS * 2) {
            // Snap to grid
            shotBubble.x = b.x;
            shotBubble.y = b.y + BUBBLE_RADIUS * 2;
            // Add to bubbles
            bubbles.push({
                x: shotBubble.x,
                y: shotBubble.y,
                color: shotBubble.color,
                popped: false
            });
            checkPop(shotBubble);
            shotBubble = null;
            return;
        }
    }
    // Hit top
    if (shotBubble.y < BUBBLE_RADIUS) {
        bubbles.push({
            x: shotBubble.x,
            y: BUBBLE_RADIUS,
            color: shotBubble.color,
            popped: false
        });
        checkPop(shotBubble);
        shotBubble = null;
    }
    // Missed all bubbles and went out of bounds
    if (shotBubble.y > canvas.height - BUBBLE_RADIUS) {
        shotBubble = null;
    }
}

function dist(a, b) {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function checkPop(bubble) {
    // Find all connected bubbles of the same color
    let toPop = [];
    let visited = new Set();
    function dfs(b) {
        bubbles.forEach(nb => {
            if (!nb.popped && nb.color === bubble.color && dist(b, nb) < BUBBLE_RADIUS * 2.1 && !visited.has(nb)) {
                visited.add(nb);
                toPop.push(nb);
                dfs(nb);
            }
        });
    }
    dfs(bubble);
    if (toPop.length >= 3) {
        toPop.forEach(b => b.popped = true);
        score += toPop.length * 10;
        scoreEl.textContent = 'Score: ' + score;
    }
    // Check for game over
    if (bubbles.some(b => !b.popped && b.y > canvas.height - 120)) {
        gameOver = true;
        setTimeout(() => alert('Game Over!'), 100);
    }
    // Check for level clear
    if (bubbles.every(b => b.popped)) {
        setTimeout(() => {
            playSound(celebrateSound);
            showCelebration();
            level++;
            alert('Level ' + level + '! Get ready for a harder challenge!');
            initBubbles();
            draw();
            gameOver = false;
            shotBubble = null;
            requestAnimationFrame(gameLoop);
        }, 500);
    }
}

function gameLoop() {
    if (!gameOver && !paused) {
        updateShotBubble();
        draw();
        requestAnimationFrame(gameLoop);
    } else if (!gameOver && paused) {
        draw();
    }
}

canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    shooter.angle = Math.atan2(my - shooter.y, mx - shooter.x);
});
canvas.addEventListener('click', shootBubble);
restartBtn.addEventListener('click', () => {
    score = 0;
    scoreEl.textContent = 'Score: 0';
    gameOver = false;
    shooter.color = COLORS[0];
    nextColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    shotBubble = null;
    initBubbles();
    draw();
    requestAnimationFrame(gameLoop);
});
if (prevBtn) {
    prevBtn.addEventListener('click', () => {
        if (level > 1) {
            lastLevel = level;
            level--;
            alert('Level ' + level + ' (Previous)');
            initBubbles();
            draw();
            gameOver = false;
            shotBubble = null;
            requestAnimationFrame(gameLoop);
        }
    });
}
if (stopBtn) {
    stopBtn.addEventListener('click', () => {
        paused = true;
    });
}
if (continueBtn) {
    continueBtn.addEventListener('click', () => {
        if (paused) {
            paused = false;
            requestAnimationFrame(gameLoop);
        }
    });
}
if (levelBtn) {
    levelBtn.addEventListener('click', () => {
        let input = prompt('Enter level number (1-10):', level);
        let newLevel = parseInt(input);
        if (!isNaN(newLevel) && newLevel >= 1 && newLevel <= 10) {
            level = newLevel;
            alert('Level ' + level + ' selected!');
            initBubbles();
            draw();
            gameOver = false;
            shotBubble = null;
            requestAnimationFrame(gameLoop);
        }
    });
}
function setMuteIcons() {
    const icon = muted ? '🔇' : '🔊';
    if (muteIconTop) muteIconTop.textContent = icon;
    if (muteIconBottom) muteIconBottom.textContent = icon;
}
if (muteBtnTop) {
    muteBtnTop.addEventListener('click', () => {
        muted = !muted;
        setMuteIcons();
        // Add sound control logic here if needed
    });
}
if (muteBtnBottom) {
    muteBtnBottom.addEventListener('click', () => {
        muted = !muted;
        setMuteIcons();
        // Add sound control logic here if needed
    });
}
setMuteIcons();

function initBubbles() {
    bubbles = [];
    let colorsToUse = COLORS;
    let rowsToFill = 5;
    if (level === 1) {
        colorsToUse = COLORS.slice(0,2); // Only two colors for easy
        rowsToFill = 3; // Only 3 rows for easy
    } else if (level === 2) {
        colorsToUse = COLORS.slice(0,3); // Three colors
        rowsToFill = 5;
    } else if (level === 3) {
        colorsToUse = COLORS.slice(0,4); // Four colors
        rowsToFill = 6;
    } else {
        colorsToUse = COLORS; // All colors
        rowsToFill = Math.min(ROWS, 7 + level - 3); // More rows as level increases
    }
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (row < rowsToFill) {
                const color = colorsToUse[Math.floor(Math.random() * colorsToUse.length)];
                bubbles.push({
                    x: col * BUBBLE_RADIUS * 2 + BUBBLE_RADIUS + (row % 2 ? BUBBLE_RADIUS : 0),
                    y: row * BUBBLE_RADIUS * 2 + BUBBLE_RADIUS,
                    color,
                    popped: false
                });
            }
        }
    }
}

// Show home/rules on load
gameContainer.style.display = 'none';
