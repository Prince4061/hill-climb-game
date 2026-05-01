const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const fuelBar = document.getElementById('fuelBar');
const coinText = document.getElementById('coinCount');
const distanceText = document.getElementById('distance');
const overlay = document.getElementById('overlay');
const retryBtn = document.getElementById('retryBtn');

let width, height, gameActive = true;
let coins = 0, fuel = 100, distanceTraveled = 0;
let inputs = { gas: false, brake: false };

// Physics Constants
const gravity = 0.25;
const friction = 0.98;

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}
window.addEventListener('resize', resize);
resize();

// Car Object
const car = {
    x: 150, y: 0, angle: 0, vX: 0, vY: 0, vA: 0,
    wheelR: 18,
    wheels: [{x: -35, y: 25}, {x: 35, y: 25}],
    reset() {
        this.x = 150; this.y = height / 2;
        this.vX = 0; this.vY = 0; this.angle = 0; this.vA = 0;
    }
};

// Terrain Logic
const terrain = {
    seed: Math.random() * 100,
    getHeight(x) {
        return Math.sin(x * 0.005 + this.seed) * 80 + Math.sin(x * 0.01) * 30 + height * 0.7;
    },
    getSlope(x) {
        return Math.atan2(this.getHeight(x + 1) - this.getHeight(x - 1), 2);
    }
};

let collectibles = [];
function spawnItems() {
    for (let i = 0; i < 20; i++) {
        collectibles.push({
            x: 800 + i * 400 + Math.random() * 200,
            type: Math.random() > 0.8 ? 'gas' : 'coin',
            collected: false
        });
    }
}
spawnItems();

function update() {
    if (!gameActive) return;

    // Fuel logic
    fuel -= (inputs.gas ? 0.15 : 0.03);
    if (fuel <= 0) {
        fuel = 0;
        if (Math.abs(car.vX) < 0.2) endGame("Fuel Over!");
    }
    fuelBar.style.width = fuel + "%";

    // Movement
    if (inputs.gas && fuel > 0) { car.vX += 0.2; car.vA += 0.005; }
    if (inputs.brake) { car.vX -= 0.1; car.vA -= 0.005; }

    car.vY += gravity;
    car.x += car.vX;
    car.y += car.vY;
    car.angle += car.vA;
    car.vX *= friction;
    car.vA *= 0.95;

    // Collision with ground
    let groundY = terrain.getHeight(car.x);
    if (car.y + 30 > groundY) {
        let slope = terrain.getSlope(car.x);
        car.y = groundY - 30;
        car.vY = 0;
        car.angle = car.angle * 0.8 + slope * 0.2;
    }

    // Collect Items
    collectibles.forEach(item => {
        if (!item.collected && Math.abs(car.x - item.x) < 40) {
            item.collected = true;
            if (item.type === 'coin') { coins += 100; coinText.innerText = coins; }
            else { fuel = Math.min(100, fuel + 40); }
        }
    });

    distanceTraveled = Math.max(distanceTraveled, Math.floor(car.x / 10));
    distanceText.innerText = distanceTraveled + " m";
}

function draw() {
    ctx.clearRect(0, 0, width, height);
    let viewX = car.x - 200;

    // Draw Terrain
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x < width + 50; x += 10) {
        ctx.lineTo(x, terrain.getHeight(x + viewX));
    }
    ctx.lineTo(width, height);
    ctx.fillStyle = "#795548"; ctx.fill();

    // Draw Car
    ctx.save();
    ctx.translate(car.x - viewX, car.y);
    ctx.rotate(car.angle);
    ctx.fillStyle = "red";
    ctx.fillRect(-40, -20, 80, 40); // Body
    ctx.fillStyle = "black";
    car.wheels.forEach(w => {
        ctx.beginPath(); ctx.arc(w.x, w.y, 15, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    // Draw Items
    collectibles.forEach(item => {
        if (!item.collected) {
            ctx.fillStyle = item.type === 'coin' ? "gold" : "red";
            ctx.beginPath();
            ctx.arc(item.x - viewX, terrain.getHeight(item.x) - 20, 15, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    update();
    requestAnimationFrame(draw);
}

function endGame(msg) {
    gameActive = false;
    overlay.style.display = 'flex';
    document.getElementById('overlayText').innerText = msg;
}

retryBtn.onclick = () => {
    location.reload();
};

// Input Handlers
const setGas = (v) => inputs.gas = v;
const setBrake = (v) => inputs.brake = v;

document.getElementById('gasBtn').onmousedown = () => setGas(true);
document.getElementById('gasBtn').onmouseup = () => setGas(false);
document.getElementById('brakeBtn').onmousedown = () => setBrake(true);
document.getElementById('brakeBtn').onmouseup = () => setBrake(false);

// Mobile touch
document.getElementById('gasBtn').ontouchstart = (e) => { e.preventDefault(); setGas(true); };
document.getElementById('gasBtn').ontouchend = () => setGas(false);
document.getElementById('brakeBtn').ontouchstart = (e) => { e.preventDefault(); setBrake(true); };
document.getElementById('brakeBtn').ontouchend = () => setBrake(false);

car.reset();
draw();