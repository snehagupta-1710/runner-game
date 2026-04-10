
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

const DEBUG_HITBOX = false;

/* detect device */
let isMobile = window.innerWidth < 768;

/* ---------------- PLAYER ---------------- */

const player = {
x: 80,
y: 180,
width: 120,
height: 120,
vy: 0,
gravity: 0.7,
jumpPower: -13,
onGround: true
};

/* ---------------- CANVAS RESPONSIVE ---------------- */

let scale = 1;
let sizeScale = 1;

function resizeCanvas(){

isMobile = window.innerWidth < 768;

let width = window.innerWidth;

if(width < 768){
canvas.width = window.innerWidth;
canvas.height = window.innerHeight * 0.6;
}else{
canvas.width = width * 0.9;
canvas.height = canvas.width * 0.45;
}

scale = canvas.width / 900;
sizeScale = Math.max(scale,1);

player.width = 140 * sizeScale;
player.height = 140 * sizeScale;

player.x = 80 * sizeScale;

player.gravity = 0.7 * sizeScale;
player.jumpPower = -13 * sizeScale;

player.y = canvas.height - player.height - (10 * sizeScale);
}

canvas.style.touchAction = "none";
window.addEventListener("resize", resizeCanvas);

/* ---------------- IMAGES ---------------- */

const playerImg = new Image();
playerImg.src = "assets/player.png";

const coinImg = new Image();
coinImg.src = "assets/coin.png";

const obstacleImg = new Image();
obstacleImg.src = "assets/obstacle.png";

const bgImg = new Image();
bgImg.src = "assets/background.png";

ctx.imageSmoothingEnabled = true;

window.onload = () => {
resizeCanvas();
};

/* ---------------- SOUNDS ---------------- */

const jumpSound = new Audio("assets/jump.mp3");
const coinSound = new Audio("assets/coin.mp3");
const hitSound = new Audio("assets/hit.mp3");

/* ---------------- GAME VARIABLES ---------------- */

let gameRunning = false;
let paused = false;

let score = 0;
let highScore = localStorage.getItem("runnerHighScore") || 0;

let coins = [];
let obstacles = [];
let particles = [];

let gameSpeed = 5 * scale;
let spawnTimer = 0;
let difficultyTimer = 0;

let bgX = 0;

/* ---------------- INPUT ---------------- */

function jump(){

if(player.onGround && !paused){

player.vy = player.jumpPower;
player.onGround = false;

jumpSound.currentTime = 0;
jumpSound.play().catch(()=>{});

}
}

document.addEventListener("keydown", e=>{
if(e.code === "Space") jump();
if(e.code === "KeyP") paused = !paused;
});

canvas.addEventListener("click", jump);
canvas.addEventListener("touchstart", jump);

/* ---------------- START GAME ---------------- */

startBtn.onclick = startGame;
restartBtn.onclick = startGame;

function startGame(){

resizeCanvas();

score = 0;
coins = [];
obstacles = [];
particles = [];

spawnTimer = 0;
difficultyTimer = 0;

gameSpeed = Math.max(5,5 * scale);

player.vy = 0;
player.onGround = true;
lastTime = 0;
scoreEl.innerText = score;

startBtn.style.display = "none";
restartBtn.style.display = "none";

gameRunning = true;
paused = false;

requestAnimationFrame(gameLoop);
}

/* ---------------- SPAWN OBJECTS ---------------- */

function spawnObjects(){

spawnTimer++;

if(spawnTimer > 120){

spawnTimer = 0;

/* smarter spacing so obstacles aren't unfair */
const lastObstacle = obstacles[obstacles.length-1];

const groundY = canvas.height - (10 * sizeScale);

/* -------- COIN SPAWN (random height) -------- */
if(Math.random() < 0.6){

const lastObstacle = obstacles[obstacles.length - 1];

/* only spawn coin if no obstacle is too close */
if(!lastObstacle || lastObstacle.x < canvas.width - (250 * scale)){

const coinHeights = [
groundY - player.height - (10 * sizeScale),
groundY - player.height - (30 * sizeScale),
groundY - player.height - (50 * sizeScale)
];

coins.push({
x: canvas.width,
y: coinHeights[Math.floor(Math.random() * coinHeights.length)],
size: 20 * sizeScale,
rotation: 0,
float: Math.random() * 6
});
}
}

/* -------- OBSTACLE SPAWN (always ground) -------- */

if(!lastObstacle || lastObstacle.x < canvas.width - (420 * scale)){

if(Math.random() < 0.5){

let size = 100 * sizeScale;

obstacles.push({
x: canvas.width,
y: canvas.height - size - (30 * sizeScale),
size: size
});
}
}

}
}

/* ---------------- COLLISION ---------------- */

function collision(player, obj) {

/* PLAYER HITBOX (smaller than sprite) */

const hitboxWidth = player.width * 0.1;
const hitboxHeight = player.height * 0.1;

const playerLeft = player.x + (player.width - hitboxWidth) / 2;
const playerRight = playerLeft + hitboxWidth;

const playerTop = player.y + (player.height - hitboxHeight) / 2;
const playerBottom = playerTop + hitboxHeight;

/* OBJECT HITBOX */

const obstacleSize = obj.size * 0.45;

const objLeft = obj.x + (obj.size - obstacleSize) / 2;
const objRight = objLeft + obstacleSize;

const objTop = obj.y + (obj.size - obstacleSize) / 2;
const objBottom = objTop + obstacleSize;

return (
playerLeft < objRight &&
playerRight > objLeft &&
playerTop < objBottom &&
playerBottom > objTop
);
}

/* ---------------- PARTICLES ---------------- */

function createParticles(x,y){

for(let i=0;i<10;i++){
particles.push({
x:x,
y:y,
vx:(Math.random()-0.5)*4,
vy:(Math.random()-0.5)*4,
life:30
});
}
}

/* ---------------- BACKGROUND ---------------- */

function drawBackground(deltaTime){

bgX -= gameSpeed * 0.4 * deltaTime;

if(bgX <= -canvas.width) bgX = 0;

ctx.drawImage(bgImg,bgX,0,canvas.width,canvas.height);
ctx.drawImage(bgImg,bgX + canvas.width,0,canvas.width,canvas.height);
}

/* ---------------- GAME LOOP ---------------- */
let lastTime = 0;
function gameLoop(time){
const deltaTime = (time - lastTime) / 16.67;
lastTime = time;
if(!gameRunning) return;

if(paused){

ctx.fillStyle="rgba(0,0,0,0.5)";
ctx.fillRect(0,0,canvas.width,canvas.height);

ctx.fillStyle="white";
ctx.font="40px Arial";
ctx.fillText("Paused",canvas.width/2-70,canvas.height/2);

requestAnimationFrame(gameLoop);
return;
}

ctx.clearRect(0,0,canvas.width,canvas.height);

drawBackground(deltaTime);

/* PLAYER PHYSICS */

player.vy += player.gravity * deltaTime;
player.y += player.vy * deltaTime;

if(player.y >= canvas.height - player.height - (10 * scale)){
player.y = canvas.height - player.height - (10 * scale);
player.vy = 0;
player.onGround = true;
}

/* PLAYER */

ctx.drawImage(playerImg,player.x,player.y,player.width,player.height);

/* PLAYER HITBOX */

if(DEBUG_HITBOX){

const hitboxWidth = player.width * 0.15;
const hitboxHeight = player.height * 0.15;

ctx.strokeStyle = "rgba(255,0,0,0.8)";
ctx.lineWidth = 3;

ctx.strokeRect(
player.x + (player.width - hitboxWidth) / 2,
player.y + (player.height - hitboxHeight) / 2,
hitboxWidth,
hitboxHeight
);
}

spawnObjects();

/* COINS */

for(let i = coins.length-1; i>=0; i--){

let coin = coins[i];

coin.x -= gameSpeed * deltaTime;
coin.rotation += 0.15;
coin.float += 0.05;
coin.y += Math.sin(coin.float)*0.5;

ctx.save();
ctx.translate(coin.x + coin.size/2, coin.y + coin.size/2);
ctx.rotate(coin.rotation);
ctx.drawImage(coinImg,-coin.size/2,-coin.size/2,coin.size,coin.size);
ctx.restore();

if(collision(player,coin)){

coinSound.currentTime = 0;
coinSound.play().catch(()=>{});

score += 10;
scoreEl.innerText = score;

createParticles(coin.x,coin.y);

coins.splice(i,1);
}
}

/* OBSTACLES */

for(let i = obstacles.length-1; i>=0; i--){

let obs = obstacles[i];

obs.x -= gameSpeed * deltaTime;

ctx.drawImage(obstacleImg,obs.x,obs.y,obs.size,obs.size);

if(collision(player,obs)){

hitSound.currentTime = 0;
hitSound.play().catch(()=>{});

gameOver();
}
}

/* PARTICLES */

for(let i = particles.length-1; i>=0; i--){

let p = particles[i];

p.x += p.vx;
p.y += p.vy;
p.life--;

ctx.fillStyle="gold";
ctx.fillRect(p.x,p.y,4,4);

if(p.life<=0) particles.splice(i,1);
}

/* CLEANUP */

coins = coins.filter(c=>c.x>-60);
obstacles = obstacles.filter(o=>o.x>-60);

/* DIFFICULTY */

difficultyTimer++;

if(difficultyTimer > 500){
gameSpeed += 0.5;
difficultyTimer = 0;
}

requestAnimationFrame(gameLoop);
}

/* ---------------- GAME OVER ---------------- */

function gameOver(){

gameRunning = false;

if(score > highScore){
highScore = score;
localStorage.setItem("runnerHighScore",highScore);
}

restartBtn.style.display = "inline-block";

ctx.fillStyle="black";
ctx.font="42px Arial";
ctx.fillText("Game Over",canvas.width/2-110,canvas.height/2);

ctx.font="24px Arial";
ctx.fillText("High Score: "+highScore,canvas.width/2-90,canvas.height/2+40);
}

