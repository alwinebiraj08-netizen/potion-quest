const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

let lastTime = 0;
let elapsedTime = 0;

const ROUND_TIME_LIMIT = 45;
const STATION_SWAP_INTERVAL = 6;
let timeLeft = ROUND_TIME_LIMIT;
let timeExpired = false;
let stationSwapTimer = STATION_SWAP_INTERVAL;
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

    if (mixResult === null && !levelComplete && !timeExpired) {
        timeLeft = Math.max(0, timeLeft - deltaTime);
        if (timeLeft <= 0) {
            timeExpired = true;
            streak = 0;
            failShakeTime = 0.4;
        }

        // Phase 18 & 23: Periodically swap ingredient station positions
        stationSwapTimer -= deltaTime;
        if (stationSwapTimer <= 0) {
            stationSwapTimer = currentLevel === 2 ? 4.5 : STATION_SWAP_INTERVAL;
            const activeItems = getActiveIngredients();
            const positions = activeItems.map((item) => item.baseX ?? item.x);
            for (let i = positions.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [positions[i], positions[j]] = [positions[j], positions[i]];
            }
            activeItems.forEach((item, idx) => {
                item.baseX = positions[idx];
            });
        }
    }

    if (failShakeTime > 0) {
        failShakeTime = Math.max(0, failShakeTime - deltaTime);
    }

    for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const p = smokePuffs[i];
        p.x += p.vx * deltaTime;
        p.y += p.vy * deltaTime;
        p.radius += 8 * deltaTime;
        p.alpha -= 0.45 * deltaTime;
        if (p.alpha <= 0) {
            smokePuffs.splice(i, 1);
        }
    }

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

    // Phase 17: Shifting laboratory platforms
    const activeItems = getActiveIngredients();
    activeItems.forEach((item, idx) => {
        if (item.baseX === undefined) {
            item.baseX = item.x;
            item.baseY = item.y;
        }
        const speed = currentLevel === 2 ? 2.1 : 1.1;
        const ampX = currentLevel === 2 ? 38 : 16;
        const ampY = currentLevel === 2 ? 16 : 6;
        item.x = item.baseX + Math.sin(elapsedTime * speed + idx * 1.4) * ampX;
        item.y = item.baseY + Math.cos(elapsedTime * (speed * 0.8) + idx * 1.1) * ampY;
    });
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

// Phase 3 & 12: Ingredient definitions & visual rendering
const INGREDIENT_TYPES = {
    red_flower: { name: 'Red Flower', color: '#e63946' },
    blue_crystal: { name: 'Blue Crystal', color: '#4cc9f0' },
    green_leaf: { name: 'Green Leaf', color: '#52b788' },
    magic_mushroom: { name: 'Magical Mushroom', color: '#b5179e' },
    golden_petals: { name: 'Golden Petals', color: '#ffd166' },
    moon_crystal: { name: 'Moon Crystal', color: '#bde0fe' },
    glowing_root: { name: 'Glowing Root', color: '#80ed99' },
    magical_dust: { name: 'Magical Dust', color: '#e0aaff' }
};

const LEVEL_1_INGREDIENTS = [
    { type: 'red_flower', x: 230, y: 455, radius: 22, collected: false },
    { type: 'blue_crystal', x: 340, y: 455, radius: 22, collected: false },
    { type: 'green_leaf', x: 460, y: 455, radius: 22, collected: false },
    { type: 'magic_mushroom', x: 570, y: 455, radius: 22, collected: false }
];

const LEVEL_2_INGREDIENTS = [
    { type: 'golden_petals', x: 230, y: 455, radius: 22, collected: false },
    { type: 'moon_crystal', x: 340, y: 455, radius: 22, collected: false },
    { type: 'glowing_root', x: 460, y: 455, radius: 22, collected: false },
    { type: 'magical_dust', x: 570, y: 455, radius: 22, collected: false }
];

function getActiveIngredients() {
    return currentLevel === 1 ? LEVEL_1_INGREDIENTS : LEVEL_2_INGREDIENTS;
}

const collectedIngredients = [];
let hoveredIngredient = null;

// Phase 5, 13 & 19: Two-player cauldron mixing system & timed potion challenges
const RECIPES = [
    { name: 'Healing Elixir', ingredients: ['red_flower', 'blue_crystal'], color: '#ff4d6d', timeLimit: 45 },
    { name: 'Forest Tonic', ingredients: ['green_leaf', 'red_flower'], color: '#52e088', timeLimit: 40 },
    { name: 'Mystic Brew', ingredients: ['blue_crystal', 'magic_mushroom'], color: '#9b5de5', timeLimit: 35 },
    { name: 'Herbal Draught', ingredients: ['green_leaf', 'magic_mushroom'], color: '#4cc9f0', timeLimit: 30 }
];

const LEVEL_1_GOAL = RECIPES.length;

let currentLevel = 1;
let currentRecipeIndex = 0;
let currentPlayer = 1;
let cauldronIngredients = [];
let mixResult = null; // null | 'success' | 'fail'
let potionsBrewed = 0;
let score = 0;
let streak = 0;
let lastPointsEarned = 0;
let hoveredCauldron = false;
let failShakeTime = 0;
let levelComplete = false;
let hoveredReplayBtn = false;
let hintActive = false;
let hoveredOrb = false;
let finalRemainingTime = 0;
let timeBonus = 0;

const LEVEL_2_RECIPES = [
    { name: 'Moonlight Draught', ingredients: ['moon_crystal', 'magical_dust', 'glowing_root'], color: '#48cae4', timeLimit: 40 },
    { name: 'Elixir of Vitality', ingredients: ['golden_petals', 'glowing_root', 'moon_crystal'], color: '#ffd166', timeLimit: 35 },
    { name: 'Arcane Surge', ingredients: ['moon_crystal', 'glowing_root', 'golden_petals', 'magical_dust'], color: '#c77dff', timeLimit: 35 },
    { name: 'Starlight Nectar', ingredients: ['golden_petals', 'magical_dust', 'moon_crystal', 'glowing_root'], color: '#f7aef8', timeLimit: 30 },
    { name: 'Grand Elixir', ingredients: ['moon_crystal', 'golden_petals', 'glowing_root', 'magical_dust'], color: '#ff9f1c', timeLimit: 25, isBoss: true }
];

function getActiveRecipes() {
    return currentLevel === 1 ? RECIPES : LEVEL_2_RECIPES;
}

const smokePuffs = [];

const CAULDRON_X = GAME_WIDTH / 2;
const CAULDRON_Y = 368;
const CAULDRON_RADIUS = 38;

function resetRound(advanceRecipe = false) {
    const activeRecipes = getActiveRecipes();
    if (advanceRecipe) {
        if (potionsBrewed >= activeRecipes.length) {
            finalRemainingTime = Math.ceil(timeLeft);
            timeBonus = finalRemainingTime * 5;
            score += timeBonus;
            levelComplete = true;
            return;
        }
        currentRecipeIndex = (currentRecipeIndex + 1) % activeRecipes.length;
    }
    for (const item of getActiveIngredients()) {
        item.collected = false;
    }
    collectedIngredients.length = 0;
    cauldronIngredients = [];
    currentPlayer = 1;
    mixResult = null;
    failShakeTime = 0;
    hintActive = false;
    timeLeft = activeRecipes[currentRecipeIndex].timeLimit || ROUND_TIME_LIMIT;
    timeExpired = false;
    stationSwapTimer = STATION_SWAP_INTERVAL;
    smokePuffs.length = 0;
}

function startLevel2() {
    currentLevel = 2;
    potionsBrewed = 0;
    currentRecipeIndex = 0;
    levelComplete = false;
    hoveredReplayBtn = false;
    resetRound(false);
}

function restartLevel1() {
    currentLevel = 1;
    potionsBrewed = 0;
    score = 0;
    streak = 0;
    lastPointsEarned = 0;
    currentRecipeIndex = 0;
    levelComplete = false;
    hoveredReplayBtn = false;
    resetRound(false);
}

function isPointInCauldron(x, y) {
    const dx = x - CAULDRON_X;
    const dy = y - CAULDRON_Y;
    return dx * dx + dy * dy <= CAULDRON_RADIUS * CAULDRON_RADIUS;
}

/**
 * Validate whether the selected ingredients match the required preparation sequence.
 * @param {string[]} selected
 * @param {string[]} required
 * @returns {boolean}
 */
function validateCombination(selected, required) {
    if (selected.length !== required.length) {
        return false;
    }
    return selected.every((val, idx) => val === required[idx]);
}

function mixPotion() {
    const recipe = getActiveRecipes()[currentRecipeIndex];
    const isMatch = validateCombination(cauldronIngredients, recipe.ingredients);

    if (isMatch) {
        mixResult = 'success';
        potionsBrewed += 1;
        lastPointsEarned = 100 + streak * 25;
        score += lastPointsEarned;
        streak += 1;
    } else {
        mixResult = 'fail';
        streak = 0;
        lastPointsEarned = 0;
        failShakeTime = 0.45;
        for (let i = 0; i < 10; i++) {
            smokePuffs.push({
                x: CAULDRON_X + (Math.random() - 0.5) * 32,
                y: CAULDRON_Y - 22,
                vx: (Math.random() - 0.5) * 24,
                vy: -25 - Math.random() * 25,
                radius: 8 + Math.random() * 10,
                alpha: 0.75
            });
        }
    }
}

/**
 * Convert mouse event coordinates to canvas logical coordinates.
 * @param {MouseEvent} event
 * @returns {{ x: number, y: number }}
 */
function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;
    return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY
    };
}

/**
 * Find the uncollected ingredient under the given canvas coordinates.
 * @param {number} x
 * @param {number} y
 */
function getIngredientAt(x, y) {
    for (const item of getActiveIngredients()) {
        if (item.collected) continue;
        const dx = x - item.x;
        const dy = y - item.y;
        if (dx * dx + dy * dy <= item.radius * item.radius) {
            return item;
        }
    }
    return null;
}

const REPLAY_BTN = { x: GAME_WIDTH / 2 - 90, y: GAME_HEIGHT / 2 + 65, w: 180, h: 44 };

function isPointInReplayBtn(x, y) {
    return x >= REPLAY_BTN.x && x <= REPLAY_BTN.x + REPLAY_BTN.w &&
           y >= REPLAY_BTN.y && y <= REPLAY_BTN.y + REPLAY_BTN.h;
}

const ORB_X = 95;
const ORB_Y = 345;
const ORB_RADIUS = 26;

function isPointInOrb(x, y) {
    const dx = x - ORB_X;
    const dy = y - ORB_Y;
    return dx * dx + dy * dy <= ORB_RADIUS * ORB_RADIUS;
}

canvas.addEventListener('mousemove', (event) => {
    const { x, y } = getCanvasCoords(event);
    if (levelComplete) {
        hoveredReplayBtn = isPointInReplayBtn(x, y);
        canvas.style.cursor = hoveredReplayBtn ? 'pointer' : 'default';
        return;
    }
    const requiredCount = getActiveRecipes()[currentRecipeIndex].ingredients.length;
    hoveredIngredient = (!timeExpired && cauldronIngredients.length < requiredCount && mixResult === null) ? getIngredientAt(x, y) : null;
    hoveredCauldron = (timeExpired || cauldronIngredients.length === requiredCount || mixResult !== null) && isPointInCauldron(x, y);
    hoveredOrb = currentLevel === 2 && isPointInOrb(x, y);
    canvas.style.cursor = (hoveredIngredient || hoveredCauldron || hoveredOrb) ? 'pointer' : 'default';
});

canvas.addEventListener('click', (event) => {
    const { x, y } = getCanvasCoords(event);

    if (levelComplete) {
        if (isPointInReplayBtn(x, y)) {
            if (currentLevel === 1) {
                startLevel2();
            } else {
                restartLevel1();
            }
        }
        return;
    }

    if (currentLevel === 2 && isPointInOrb(x, y)) {
        hintActive = !hintActive;
        return;
    }

    if (timeExpired && isPointInCauldron(x, y)) {
        resetRound(false);
        return;
    }

    if (mixResult !== null && isPointInCauldron(x, y)) {
        resetRound(mixResult === 'success');
        return;
    }

    const requiredCount = getActiveRecipes()[currentRecipeIndex].ingredients.length;

    if (cauldronIngredients.length === requiredCount && mixResult === null && isPointInCauldron(x, y)) {
        mixPotion();
        return;
    }

    if (!timeExpired && cauldronIngredients.length < requiredCount && mixResult === null) {
        const clicked = getIngredientAt(x, y);
        if (clicked) {
            clicked.collected = true;
            collectedIngredients.push(clicked.type);
            cauldronIngredients.push(clicked.type);
            hoveredIngredient = null;
            currentPlayer = currentPlayer === 1 ? 2 : 1;
            canvas.style.cursor = 'default';
        }
    }
});

/**
 * Draw a single potion ingredient with its unique visual appearance.
 * @param {{ type: string, x: number, y: number, radius: number }} item
 */
function drawIngredient(item) {
    const { type, x, y } = item;
    ctx.save();
    ctx.translate(x, y);

    if (type === 'red_flower') {
        // Stem
        ctx.strokeStyle = '#3a7d44';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(0, 20);
        ctx.stroke();

        // Petals
        ctx.fillStyle = '#e63946';
        for (let i = 0; i < 5; i++) {
            const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
            const px = Math.cos(angle) * 9;
            const py = Math.sin(angle) * 9 - 2;
            ctx.beginPath();
            ctx.arc(px, py, 7, 0, Math.PI * 2);
            ctx.fill();
        }

        // Golden center
        ctx.fillStyle = '#ffb703';
        ctx.beginPath();
        ctx.arc(0, -2, 5, 0, Math.PI * 2);
        ctx.fill();
    } else if (type === 'blue_crystal') {
        // Soft cyan glow
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
        glow.addColorStop(0, 'rgba(76, 201, 240, 0.45)');
        glow.addColorStop(1, 'rgba(76, 201, 240, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();

        // Main crystal shard
        ctx.fillStyle = '#4cc9f0';
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(11, -2);
        ctx.lineTo(7, 16);
        ctx.lineTo(-7, 16);
        ctx.lineTo(-11, -2);
        ctx.closePath();
        ctx.fill();

        // Facet highlight
        ctx.fillStyle = '#a9def9';
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(5, -2);
        ctx.lineTo(0, 16);
        ctx.lineTo(-5, -2);
        ctx.closePath();
        ctx.fill();
    } else if (type === 'green_leaf') {
        // Leaf body
        ctx.fillStyle = '#52b788';
        ctx.beginPath();
        ctx.moveTo(-14, 10);
        ctx.quadraticCurveTo(-12, -14, 14, -14);
        ctx.quadraticCurveTo(12, 12, -14, 10);
        ctx.fill();

        // Central vein & stem
        ctx.strokeStyle = '#95d5b2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-16, 12);
        ctx.quadraticCurveTo(-2, -2, 10, -10);
        ctx.stroke();
    } else if (type === 'magic_mushroom') {
        // Magical aura
        const glow = ctx.createRadialGradient(0, -4, 2, 0, -4, 26);
        glow.addColorStop(0, 'rgba(181, 23, 158, 0.4)');
        glow.addColorStop(1, 'rgba(181, 23, 158, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -4, 26, 0, Math.PI * 2);
        ctx.fill();

        // Stem
        ctx.fillStyle = '#e8dff0';
        ctx.beginPath();
        ctx.roundRect(-5, 0, 10, 16, 3);
        ctx.fill();

        // Cap
        ctx.fillStyle = '#b5179e';
        ctx.beginPath();
        ctx.arc(0, 2, 16, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        // Glowing spots
        ctx.fillStyle = '#f7aef8';
        ctx.beginPath();
        ctx.arc(-6, -5, 2.5, 0, Math.PI * 2);
        ctx.arc(5, -7, 3, 0, Math.PI * 2);
        ctx.arc(1, -2, 2, 0, Math.PI * 2);
        ctx.fill();
    } else if (type === 'golden_petals') {
        // Warm golden aura
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        glow.addColorStop(0, 'rgba(255, 209, 102, 0.45)');
        glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();

        // Cluster of 3 golden petals
        ctx.fillStyle = '#ffd166';
        const offsets = [[-7, 2, -0.4], [7, 2, 0.4], [0, -6, 0]];
        for (const [ox, oy, rot] of offsets) {
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.ellipse(0, 0, 6, 11, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    } else if (type === 'moon_crystal') {
        // Silver-blue lunar glow
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
        glow.addColorStop(0, 'rgba(189, 224, 254, 0.5)');
        glow.addColorStop(1, 'rgba(189, 224, 254, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();

        // Crescent-like twin crystal
        ctx.fillStyle = '#bde0fe';
        ctx.beginPath();
        ctx.moveTo(-4, -18);
        ctx.lineTo(10, -4);
        ctx.lineTo(4, 16);
        ctx.lineTo(-10, 12);
        ctx.lineTo(-12, -4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-2, -4, 3, 0, Math.PI * 2);
        ctx.fill();
    } else if (type === 'glowing_root') {
        // Bioluminescent root aura
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        glow.addColorStop(0, 'rgba(128, 237, 153, 0.4)');
        glow.addColorStop(1, 'rgba(128, 237, 153, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();

        // Twisted root branches
        ctx.strokeStyle = '#6b4c35';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(-6, 0, -12, 14);
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(6, 2, 10, 15);
        ctx.stroke();

        // Glowing veins/tips
        ctx.fillStyle = '#80ed99';
        ctx.beginPath();
        ctx.arc(-12, 14, 3, 0, Math.PI * 2);
        ctx.arc(10, 15, 3, 0, Math.PI * 2);
        ctx.arc(0, -14, 3.5, 0, Math.PI * 2);
        ctx.fill();
    } else if (type === 'magical_dust') {
        // Sparkling violet dust pouch / cloud
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        glow.addColorStop(0, 'rgba(224, 170, 255, 0.5)');
        glow.addColorStop(1, 'rgba(224, 170, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();

        // Small pile of dust
        ctx.fillStyle = '#c77dff';
        ctx.beginPath();
        ctx.moveTo(-14, 12);
        ctx.quadraticCurveTo(0, -10, 14, 12);
        ctx.closePath();
        ctx.fill();

        // Sparkles
        ctx.fillStyle = '#ffffff';
        const sparkles = [[-6, -2], [5, -6], [0, 3], [9, 4], [-9, 6]];
        for (const [sx, sy] of sparkles) {
            ctx.beginPath();
            ctx.arc(sx, sy, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    if (hintActive) {
        const recipe = getActiveRecipes()[currentRecipeIndex];
        if (recipe.ingredients.includes(type)) {
            ctx.strokeStyle = 'rgba(128, 237, 153, 0.85)';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(0, 0, item.radius + 7, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }
    }

    if (item === hoveredIngredient) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, item.radius + 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(INGREDIENT_TYPES[type].name, 0, -item.radius - 10);
    }

    ctx.restore();
}

/**
 * Draw additional shelves, potions, and interactive Arcane Orb for Level 2.
 */
function drawAdvancedLabExtras() {
    // Glowing arcane rune circle on the floor beneath the table
    ctx.save();
    ctx.strokeStyle = `rgba(199, 125, 255, ${(0.25 + 0.15 * Math.sin(elapsedTime * 2)).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(GAME_WIDTH / 2, 520, 150, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(GAME_WIDTH / 2, 520, 110, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Hanging magical lanterns
    const lanterns = [180, 620];
    for (const lx of lanterns) {
        ctx.strokeStyle = '#3f3154';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, 42);
        ctx.stroke();

        const lGlow = ctx.createRadialGradient(lx, 52, 2, lx, 52, 34);
        lGlow.addColorStop(0, 'rgba(72, 202, 228, 0.55)');
        lGlow.addColorStop(1, 'rgba(72, 202, 228, 0)');
        ctx.fillStyle = lGlow;
        ctx.beginPath();
        ctx.arc(lx, 52, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#90e0ef';
        ctx.beginPath();
        ctx.roundRect(lx - 8, 42, 16, 20, 4);
        ctx.fill();
    }

    // Extra third shelf on the right wall
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(430, 345, 300, 12);
    ctx.fillStyle = '#3d2514';
    ctx.fillRect(430, 357, 300, 4);

    // Extra glowing potions on the third shelf
    drawBottle(455, 303, 22, 42, '#c77dff', true);
    drawBottle(495, 310, 20, 35, '#48cae4', true);
    drawBottle(535, 305, 24, 40, '#ff758f', true);
    drawBottle(580, 312, 18, 33, '#80ed99', false);
    drawBottle(620, 302, 22, 43, '#ffd166', true);
    drawBottle(665, 308, 20, 37, '#9b5de5', true);

    // Arcane Crystal Orb on a pedestal (interactive hint object)
    ctx.fillStyle = '#3a304d';
    ctx.fillRect(ORB_X - 18, ORB_Y + 22, 36, 48);
    ctx.fillStyle = '#4e4166';
    ctx.fillRect(ORB_X - 24, ORB_Y + 18, 48, 8);

    const orbGlow = ctx.createRadialGradient(ORB_X, ORB_Y, 4, ORB_X, ORB_Y, hoveredOrb || hintActive ? 42 : 30);
    orbGlow.addColorStop(0, hintActive ? 'rgba(128, 237, 153, 0.7)' : 'rgba(199, 125, 255, 0.55)');
    orbGlow.addColorStop(1, 'rgba(199, 125, 255, 0)');
    ctx.fillStyle = orbGlow;
    ctx.beginPath();
    ctx.arc(ORB_X, ORB_Y, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hintActive ? '#80ed99' : '#c77dff';
    ctx.beginPath();
    ctx.arc(ORB_X, ORB_Y, ORB_RADIUS - 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(ORB_X - 7, ORB_Y - 7, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e6dff0';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hintActive ? 'Hint ON' : 'Hint Orb', ORB_X, ORB_Y - 34);
}

/**
 * Draw the Recipe Board displaying all potions and their required ingredients.
 */
function drawRecipeBoard() {
    const activeRecipes = getActiveRecipes();
    const boardX = 250;
    const boardY = 18;
    const boardW = 240;
    const boardH = 34 + activeRecipes.length * 26;

    // Wooden frame & parchment background
    ctx.fillStyle = '#3d2514';
    ctx.beginPath();
    ctx.roundRect(boardX - 4, boardY - 4, boardW + 8, boardH + 8, 8);
    ctx.fill();

    ctx.fillStyle = '#f0e2c4';
    ctx.beginPath();
    ctx.roundRect(boardX, boardY, boardW, boardH, 6);
    ctx.fill();

    // Header
    ctx.fillStyle = '#3d2514';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Recipe Board', boardX + boardW / 2, boardY + 8);

    // Recipe rows
    ctx.textAlign = 'left';
    activeRecipes.forEach((recipe, index) => {
        const rowY = boardY + 30 + index * 26;
        const isActive = index === currentRecipeIndex;

        if (isActive) {
            ctx.fillStyle = 'rgba(255, 183, 3, 0.22)';
            ctx.fillRect(boardX + 6, rowY - 3, boardW - 12, 22);
        }

        // Potion color dot
        ctx.fillStyle = recipe.color;
        ctx.beginPath();
        ctx.arc(boardX + 16, rowY + 7, 5, 0, Math.PI * 2);
        ctx.fill();

        // Potion name & required preparation sequence (1st -> 2nd)
        ctx.fillStyle = isActive ? '#1a0f08' : '#4a3525';
        ctx.font = isActive ? 'bold 11px system-ui, sans-serif' : '11px system-ui, sans-serif';
        const reqs = recipe.ingredients.map((t) => INGREDIENT_TYPES[t].name).join(' → ');
        ctx.fillText(`${recipe.name}: ${reqs}`, boardX + 26, rowY + 1);
    });
}

/**
 * Draw the two-player mixing & recipe HUD.
 */
function drawHUD() {
    const recipe = getActiveRecipes()[currentRecipeIndex];

    // Top-left: Player turns & cauldron slots
    ctx.fillStyle = 'rgba(18, 14, 26, 0.82)';
    ctx.strokeStyle = '#4a3b69';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(16, 16, 270, 74, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e6dff0';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const requiredCount = recipe.ingredients.length;
    const turnText = cauldronIngredients.length < requiredCount
        ? `Turn: Player ${currentPlayer} (Step ${cauldronIngredients.length + 1}/${requiredCount})`
        : 'Cauldron Ready!';
    ctx.fillText(turnText, 28, 26);

    const p1Name = cauldronIngredients[0] ? INGREDIENT_TYPES[cauldronIngredients[0]].name : '---';
    const p2Name = cauldronIngredients[1] ? INGREDIENT_TYPES[cauldronIngredients[1]].name : '---';
    ctx.fillStyle = '#b8a9d4';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`Step 1 (P1): ${p1Name}`, 28, 48);
    ctx.fillText(`Step 2 (P2): ${p2Name}`, 28, 66);
    if (requiredCount > 2) {
        const p3Name = cauldronIngredients[2] ? INGREDIENT_TYPES[cauldronIngredients[2]].name : '---';
        ctx.fillText(`Step 3 (P1): ${p3Name}`, 28, 84);
    }
    if (requiredCount > 3) {
        const p4Name = cauldronIngredients[3] ? INGREDIENT_TYPES[cauldronIngredients[3]].name : '---';
        ctx.fillText(`Step 4 (P2): ${p4Name}`, 28, 102);
    }

    // Top-right: Target Potion Recipe & Score
    ctx.fillStyle = 'rgba(18, 14, 26, 0.82)';
    ctx.strokeStyle = '#4a3b69';
    ctx.beginPath();
    ctx.roundRect(GAME_WIDTH - 286, 16, 270, 74, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = recipe.isBoss ? '#ff9f1c' : '#ffd166';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(recipe.isBoss ? `BOSS: ${recipe.name}` : `Target: ${recipe.name}`, GAME_WIDTH - 274, 26);

    ctx.fillStyle = '#b8a9d4';
    ctx.font = '12px system-ui, sans-serif';
    const reqNames = recipe.ingredients.map((t) => INGREDIENT_TYPES[t].name).join(' → ');
    ctx.fillText(`Order: ${reqNames}`, GAME_WIDTH - 274, 48);
    ctx.fillStyle = '#80ed99';
    ctx.fillText(`Score: ${score}  |  Brewed: ${potionsBrewed}`, GAME_WIDTH - 274, 66);

    const seconds = Math.ceil(timeLeft);
    ctx.fillStyle = seconds <= 8 ? '#ff6b6b' : seconds <= 15 ? '#ffd166' : '#e6dff0';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Time: ${seconds}s`, GAME_WIDTH - 28, 26);

    ctx.fillStyle = '#c77dff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`Swap in: ${Math.ceil(stationSwapTimer)}s`, GAME_WIDTH - 28, 44);

    // Cauldron prompt / mix result
    if (timeExpired) {
        ctx.fillStyle = '#ff6b6b';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText("Time's Up! (Click Cauldron to Retry)", CAULDRON_X, CAULDRON_Y - 52);
    } else if (cauldronIngredients.length === requiredCount && mixResult === null) {
        ctx.fillStyle = hoveredCauldron ? '#80ed99' : '#e6dff0';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Click Cauldron to Mix!', CAULDRON_X, CAULDRON_Y - 52);
    } else if (mixResult === 'success') {
        ctx.fillStyle = '#80ed99';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${recipe.name} Prepared! +${lastPointsEarned} pts (Click for Next)`, CAULDRON_X, CAULDRON_Y - 52);
    } else if (mixResult === 'fail') {
        ctx.fillStyle = '#ff6b6b';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Wrong Combination or Sequence! (Click Cauldron to Retry)', CAULDRON_X, CAULDRON_Y - 52);
    }
}

/**
 * Draw the Level 1 Complete transition screen.
 */
function drawLevelCompleteScreen() {
    ctx.fillStyle = 'rgba(13, 9, 23, 0.85)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Card
    const cardW = 420;
    const cardH = 260;
    const cardX = (GAME_WIDTH - cardW) / 2;
    const cardY = (GAME_HEIGHT - cardH) / 2;

    ctx.fillStyle = '#1f1730';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(currentLevel === 1 ? 'Level 1 Complete!' : 'Victory! Master Alchemist!', GAME_WIDTH / 2, cardY + 52);

    ctx.fillStyle = '#e6dff0';
    ctx.font = '15px system-ui, sans-serif';
    const subtitle = currentLevel === 1
        ? 'You mastered the basic potion challenges!'
        : 'You conquered the Grand Elixir and all alchemy trials!';
    ctx.fillText(subtitle, GAME_WIDTH / 2, cardY + 95);

    ctx.fillStyle = '#80ed99';
    ctx.font = 'bold 18px system-ui, sans-serif';
    const goal = getActiveRecipes().length;
    ctx.fillText(`Final Score: ${score}  |  Potions: ${potionsBrewed}/${goal}`, GAME_WIDTH / 2, cardY + 132);

    ctx.fillStyle = '#bde0fe';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`Remaining Time: ${finalRemainingTime}s (+${timeBonus} time bonus)`, GAME_WIDTH / 2, cardY + 162);

    // Action button
    ctx.fillStyle = hoveredReplayBtn ? '#68d89b' : '#52b788';
    ctx.beginPath();
    ctx.roundRect(REPLAY_BTN.x, REPLAY_BTN.y, REPLAY_BTN.w, REPLAY_BTN.h, 8);
    ctx.fill();

    ctx.fillStyle = '#0e1713';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(currentLevel === 1 ? 'Enter Level 2' : 'Play Again', GAME_WIDTH / 2, REPLAY_BTN.y + REPLAY_BTN.h / 2);
}

/**
 * Render the 2D canvas scene.
 */
function render() {
    ctx.save();
    if (failShakeTime > 0) {
        const intensity = failShakeTime * 12;
        ctx.translate((Math.random() - 0.5) * intensity, (Math.random() - 0.5) * intensity);
    }

    drawBackground();
    if (currentLevel === 2) {
        drawAdvancedLabExtras();
    }
    drawRecipeBoard();

    // Override cauldron liquid color on failed mixture
    if (mixResult === 'fail') {
        ctx.fillStyle = '#6b4c35';
        ctx.beginPath();
        ctx.ellipse(CAULDRON_X, CAULDRON_Y - 22, 22, 5, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw rising smoke puffs from failed mixture
    for (const p of smokePuffs) {
        ctx.fillStyle = `rgba(90, 75, 95, ${Math.max(0, p.alpha).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    for (const item of getActiveIngredients()) {
        if (!item.collected) {
            // Draw moving laboratory platform beneath each ingredient
            ctx.fillStyle = '#3d2514';
            ctx.beginPath();
            ctx.roundRect(item.x - 28, item.y + 18, 56, 10, 4);
            ctx.fill();
            ctx.strokeStyle = '#6e4526';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            drawIngredient(item);
        }
    }

    drawHUD();
    ctx.restore();

    if (levelComplete) {
        drawLevelCompleteScreen();
    }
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
