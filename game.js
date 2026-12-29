const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

let lastTime = 0;
let elapsedTime = 0;

// Ambient floating dust motes / magical sparkles in the laboratory
const motes = Array.from({ length: 20 }, () => ({
    x: Math.random() * GAME_WIDTH,
    y: Math.random() * (GAME_HEIGHT * 0.8),
    vx: (Math.random() - 0.5) * 12,
    vy: -Math.random() * 10 - 4,
    radius: Math.random() * 1.8 + 0.8,
    phase: Math.random() * Math.PI * 2
}));

/**
 * Update game state.
 * @param {number} deltaTime - Time elapsed since last frame in seconds.
 */
function update(deltaTime) {
    elapsedTime += deltaTime;

    for (const m of motes) {
        m.x += m.vx * deltaTime;
        m.y += m.vy * deltaTime;

        if (m.y < 20) {
            m.y = GAME_HEIGHT * 0.78;
            m.x = Math.random() * GAME_WIDTH;
        }
        if (m.x < 0) m.x = GAME_WIDTH;
        if (m.x > GAME_WIDTH) m.x = 0;
    }
}

/**
 * Draw a single potion bottle on a shelf or table.
 */
function drawBottle(x, y, width, height, color, hasGlow = false) {
    if (hasGlow) {
        const glow = ctx.createRadialGradient(x + width / 2, y + height / 2, 2, x + width / 2, y + height / 2, width * 1.4);
        glow.addColorStop(0, color + '55');
        glow.addColorStop(1, color + '00');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x + width / 2, y + height / 2, width * 1.4, 0, Math.PI * 2);
        ctx.fill();
    }

    // Bottle body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y + height * 0.3, width, height * 0.7, 5);
    ctx.fill();

    // Glass highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x + 3, y + height * 0.36, 3, height * 0.52);

    // Bottle neck
    const neckW = width * 0.45;
    const neckX = x + (width - neckW) / 2;
    ctx.fillStyle = '#a8c6d4';
    ctx.fillRect(neckX, y + height * 0.1, neckW, height * 0.22);

    // Cork
    ctx.fillStyle = '#9c6b3b';
    ctx.fillRect(neckX + 1, y, neckW - 2, height * 0.12);
}

/**
 * Draw a flickering candle.
 */
function drawCandle(x, y) {
    // Candle body
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(x - 5, y - 22, 10, 22);

    // Melted wax drip
    ctx.fillStyle = '#d4c3a3';
    ctx.fillRect(x - 5, y - 22, 3, 7);

    // Flicker
    const flicker = Math.sin(elapsedTime * 12 + x) * 1.5;
    const glow = ctx.createRadialGradient(x, y - 30, 2, x, y - 30, 38);
    glow.addColorStop(0, 'rgba(255, 190, 80, 0.45)');
    glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 30, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffae34';
    ctx.beginPath();
    ctx.ellipse(x + flicker * 0.3, y - 29, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.ellipse(x + flicker * 0.2, y - 28, 2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
}

/**
 * Draw the fantasy alchemy laboratory background.
 */
function drawBackground() {
    // 1. Stone laboratory wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT * 0.72);
    wallGrad.addColorStop(0, '#1a1526');
    wallGrad.addColorStop(1, '#2b223d');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT * 0.72);

    // Subtle stone brick lines
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = 1.5;
    const brickH = 36;
    const brickW = 72;
    for (let row = 0; row * brickH < GAME_HEIGHT * 0.72; row++) {
        const y = row * brickH;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_WIDTH, y);
        ctx.stroke();

        const offset = (row % 2) * (brickW / 2);
        for (let x = offset; x < GAME_WIDTH; x += brickW) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + brickH);
            ctx.stroke();
        }
    }

    // 2. Arched gothic window (center-left)
    const winX = 110;
    const winY = 70;
    const winW = 110;
    const winH = 160;
    ctx.fillStyle = '#120d1d';
    ctx.beginPath();
    ctx.arc(winX + winW / 2, winY + winW / 2, winW / 2, Math.PI, 0);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.lineTo(winX, winY + winH);
    ctx.closePath();
    ctx.fill();

    // Moon visible through window
    ctx.fillStyle = '#e8dcff';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.65, winY + 55, 16, 0, Math.PI * 2);
    ctx.fill();

    // Window frame & mullions
    ctx.strokeStyle = '#3f3154';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(winX + winW / 2, winY);
    ctx.lineTo(winX + winW / 2, winY + winH);
    ctx.moveTo(winX, winY + winH * 0.55);
    ctx.lineTo(winX + winW, winY + winH * 0.55);
    ctx.stroke();

    // 3. Wooden shelves on the right wall
    const shelves = [
        { x: 430, y: 145, w: 300 },
        { x: 430, y: 255, w: 300 }
    ];
    for (const s of shelves) {
        // Shelf plank
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(s.x, s.y, s.w, 12);
        ctx.fillStyle = '#3d2514';
        ctx.fillRect(s.x, s.y + 12, s.w, 4);
        // Brackets
        ctx.fillRect(s.x + 20, s.y + 16, 10, 18);
        ctx.fillRect(s.x + s.w - 30, s.y + 16, 10, 18);
    }

    // Bottles & books on top shelf
    drawBottle(450, 105, 22, 40, '#e04f5f', true);
    drawBottle(482, 113, 18, 32, '#4cc9f0', false);
    drawBottle(510, 100, 24, 45, '#72efdd', true);
    // Spellbooks
    ctx.fillStyle = '#6b2d5c';
    ctx.fillRect(560, 103, 16, 42);
    ctx.fillStyle = '#2d4a6b';
    ctx.fillRect(578, 108, 14, 37);
    ctx.fillStyle = '#7a542e';
    ctx.fillRect(594, 100, 18, 45);
    drawBottle(640, 108, 20, 37, '#f7b801', false);
    drawBottle(672, 102, 24, 43, '#b5179e', true);

    // Bottles on bottom shelf
    drawBottle(445, 212, 26, 43, '#80ed99', true);
    drawBottle(485, 220, 18, 35, '#ff9f1c', false);
    drawBottle(520, 215, 22, 40, '#4895ef', true);
    drawBottle(565, 218, 20, 37, '#f72585', false);
    drawBottle(610, 210, 25, 45, '#9b5de5', true);
    drawBottle(655, 222, 18, 33, '#00bbf9', false);

    // 4. Wooden floorboards
    const floorY = GAME_HEIGHT * 0.72;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, GAME_HEIGHT);
    floorGrad.addColorStop(0, '#362317');
    floorGrad.addColorStop(1, '#1c110b');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, GAME_WIDTH, GAME_HEIGHT - floorY);

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    for (let y = floorY; y < GAME_HEIGHT; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_WIDTH, y);
        ctx.stroke();
    }

    // 5. Foreground Potion / Alchemy Table
    const tableX = 160;
    const tableY = 390;
    const tableW = 480;
    const tableH = 24;

    // Table legs
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(tableX + 28, tableY + tableH, 22, 145);
    ctx.fillRect(tableX + tableW - 50, tableY + tableH, 22, 145);

    // Table top
    ctx.fillStyle = '#6e4526';
    ctx.fillRect(tableX, tableY, tableW, tableH);
    ctx.fillStyle = '#875732';
    ctx.fillRect(tableX, tableY, tableW, 5);

    // Decorative items on the potion table
    drawCandle(tableX + 45, tableY);
    drawBottle(tableX + 95, tableY - 42, 24, 42, '#4cc9f0', true);
    drawBottle(tableX + 130, tableY - 34, 18, 34, '#f72585', false);

    // Bubbling cauldron in the center of the table
    const caulX = GAME_WIDTH / 2;
    const caulY = tableY - 22;
    ctx.fillStyle = '#242730';
    ctx.beginPath();
    ctx.arc(caulX, caulY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#343845';
    ctx.beginPath();
    ctx.ellipse(caulX, caulY - 22, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Glowing green potion inside cauldron
    ctx.fillStyle = '#52e088';
    ctx.beginPath();
    ctx.ellipse(caulX, caulY - 22, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mortar & pestle on the right side of the table
    ctx.fillStyle = '#7c788a';
    ctx.beginPath();
    ctx.arc(tableX + tableW - 115, tableY - 12, 16, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(tableX + tableW - 131, tableY - 16, 32, 5);

    drawCandle(tableX + tableW - 45, tableY);

    // 6. Floating magical dust motes
    for (const m of motes) {
        const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(elapsedTime * 2.5 + m.phase));
        ctx.fillStyle = `rgba(210, 185, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

/**
 * Render the 2D canvas scene.
 */
function render() {
    drawBackground();
}

/**
 * Main game loop driven by requestAnimationFrame.
 * @param {number} timestamp
 */
function gameLoop(timestamp) {
    const deltaTime = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    update(deltaTime);
    render();

    requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
    lastTime = timestamp;
    gameLoop(timestamp);
});
