const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

let lastTime = 0;

/**
 * Update game state.
 * @param {number} deltaTime - Time elapsed since last frame in seconds.
 */
function update(deltaTime) {
    // Phase 1: Game state updates will be added in later phases.
}

/**
 * Render the 2D canvas scene.
 */
function render() {
    // Clear canvas
    ctx.fillStyle = '#1c1629';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle background grid
    ctx.strokeStyle = 'rgba(138, 109, 191, 0.12)';
    ctx.lineWidth = 1;
    const tileSize = 40;

    for (let x = 0; x <= GAME_WIDTH; x += tileSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, GAME_HEIGHT);
        ctx.stroke();
    }

    for (let y = 0; y <= GAME_HEIGHT; y += tileSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_WIDTH, y);
        ctx.stroke();
    }

    // Placeholder title text
    ctx.fillStyle = '#e6dff0';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Potion Quest', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16);

    ctx.fillStyle = '#9e8fb8';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('2D Canvas Ready', GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20);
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
