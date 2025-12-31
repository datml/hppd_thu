const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("scoreDisplay");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

const scoreSound = document.getElementById("eatSound");
const bgMusic = document.getElementById("bgMusic");
bgMusic.volume = 0.5;

// --- CẤU HÌNH LỜI CHÚC CHO THƯ ---
const milestones = {
    5: "Tuổi 22 xinh đẹp tuyệt trần, ra đường ai cũng ngước nhìn! 💃",
    10: " CV gửi đâu trúng đó, offer lương nghìn đô! 💸",
    15: " làm sếp lớn, tiền tiêu không phải nghĩ! 🚀",
    20: "Tìm được tiểu soái ca đẹp trai làm người yêu ! 🤴"
};
const FINAL_SCORE = 25;
const WIN_MSG = "Chốt đơn: Chúc Thư hạnh phúc và thành công rực rỡ!";

// --- BIẾN GAME ---
let isGameRunning = false;
let isPaused = false;
let canResume = false;
let score = 0;
let gameLoop;
let items = [];
let spawnRate = 70; // Tăng số này lên để quà ra thưa hơn một chút
let dropSpeedBase = 1.5; // GIẢM TỐC ĐỘ RƠI CƠ BẢN (Cũ là 2)

// Giỏ hứng quà
const basket = {
    x: canvas.width / 2 - 30,
    y: canvas.height - 60,
    width: 60,
    height: 40,
    color: "#d81b60",
    
    draw: function() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + this.width, this.y);
        ctx.lineTo(this.x + this.width - 10, this.y + this.height);
        ctx.lineTo(this.x + 10, this.y + this.height);
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = "#880e4f";
        ctx.lineWidth = 3;
        ctx.stroke();
        
        ctx.font = "20px Arial";
        ctx.fillText("👜", this.x + 20, this.y + 28);
    }
};

// Lớp vật phẩm rơi
class FallingItem {
    constructor() {
        this.size = 30;
        this.x = Math.random() * (canvas.width - this.size);
        this.y = -this.size;
        
        // TỐC ĐỘ RƠI CHẬM HƠN
        // Random từ 1.5 đến 2.5, tăng rất ít theo điểm
        this.speed = dropSpeedBase + (Math.random() * 1.0) + (score * 0.05); 
        
        let rand = Math.random();
        if (rand > 0.2) {
            this.type = "good";
            const icons = ["🎁", "💖", "🌟", "🌹", "💄"];
            this.icon = icons[Math.floor(Math.random() * icons.length)];
        } else {
            this.type = "bad";
            const badIcons = ["💣", "deadline", "😩"];
            this.icon = badIcons[Math.floor(Math.random() * badIcons.length)] === "deadline" ? "📝" : "💣";
        }
    }

    draw() {
        ctx.font = "28px Arial";
        ctx.fillText(this.icon, this.x, this.y + this.size);
    }

    update() {
        this.y += this.speed;
    }
}

// --- INPUT HANDLING ---
function updateBasketPosition(clientX) {
    if (!isGameRunning || isPaused) return;
    const rect = canvas.getBoundingClientRect();
    let relativeX = clientX - rect.left;
    basket.x = relativeX - basket.width / 2;
    if (basket.x < 0) basket.x = 0;
    if (basket.x + basket.width > canvas.width) basket.x = canvas.width - basket.width;
}

canvas.addEventListener("mousemove", (e) => { updateBasketPosition(e.clientX); });
canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    updateBasketPosition(e.touches[0].clientX);
}, { passive: false });

function handleGlobalInput(e) {
    if (isPaused && canResume) {
        resumeGame();
    }
}
window.addEventListener("mousedown", handleGlobalInput);
window.addEventListener("touchstart", handleGlobalInput);


// --- LOGIC GAME ---
function startGame() {
    if (isGameRunning) return;
    score = 0; items = []; isGameRunning = true; isPaused = false;
    dropSpeedBase = 1.5; // Reset tốc độ chậm
    updateScore();
    
    startBtn.style.display = "none";
    restartBtn.style.display = "none";
    document.getElementById("container").style.display = "block";
    document.getElementById("celebration").style.display = "none";
    
    bgMusic.play().catch(e => console.log("Audio interaction needed"));
    gameLoop = requestAnimationFrame(animate);
}

function animate() {
    if (!isGameRunning) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (Math.random() * 100 < (2 + score/5)) {
        items.push(new FallingItem());
    }
    
    for (let i = 0; i < items.length; i++) {
        let item = items[i];
        item.update();
        item.draw();
        
        if (checkCollision(basket, item)) {
            if (item.type === "good") {
                score++;
                scoreSound.currentTime = 0; scoreSound.play();
                updateScore();
                checkMilestone();
            } else {
                gameOver();
            }
            items.splice(i, 1); i--; continue;
        }
        
        if (item.y > canvas.height) {
            items.splice(i, 1); i--;
        }
    }
    
    basket.draw();
    
    if (!isPaused) {
        gameLoop = requestAnimationFrame(animate);
    }
}

function checkCollision(basket, item) {
    return (item.x < basket.x + basket.width &&
            item.x + item.size > basket.x &&
            item.y + item.size > basket.y &&
            item.y < basket.y + basket.height);
}

function updateScore() { scoreElement.innerText = "Điểm: " + score; }

function checkMilestone() {
    if (milestones[score]) { showWish(milestones[score]); }
    if (score >= FINAL_SCORE) { celebrate(); }
}

function showWish(message) {
    isPaused = true;
    canResume = false;
    cancelAnimationFrame(gameLoop);
    
    const popup = document.getElementById("wishPopup");
    const text = document.getElementById("wishPopupText");
    const guide = document.getElementById("continueInstruction");
    
    text.innerText = message;
    guide.style.opacity = 0;
    popup.style.display = "flex";
    
    launchConfetti(30);
    createBalloons(); // <--- GỌI HIỆU ỨNG BÓNG BAY Ở ĐÂY

    setTimeout(() => {
        canResume = true;
        guide.style.opacity = 1;
    }, 2000); 
}

function resumeGame() {
    document.getElementById("wishPopup").style.display = "none";
    // Xóa bóng bay khi chơi tiếp cho đỡ rối mắt
    document.querySelectorAll('.balloon').forEach(el => el.remove());
    isPaused = false;
    gameLoop = requestAnimationFrame(animate);
}

function gameOver() {
    isGameRunning = false;
    cancelAnimationFrame(gameLoop);
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0,0,canvas.width, canvas.height);
    ctx.fillStyle = "white"; ctx.font = "30px Arial"; ctx.textAlign = "center";
    ctx.fillText("Game Over!", canvas.width/2, canvas.height/2);
    ctx.font = "20px Arial"; ctx.fillText("Gặp Deadline rồi 😭", canvas.width/2, canvas.height/2 + 35);
    startBtn.style.display = "none"; restartBtn.style.display = "inline-block";
}

function celebrate() {
    isGameRunning = false;
    cancelAnimationFrame(gameLoop);
    bgMusic.pause();
    document.getElementById("container").style.display = "none";
    document.getElementById("celebration").style.display = "flex";
    document.getElementById("finalWishText").innerText = WIN_MSG;
    launchConfetti(200);
    createBalloons(); // Thả bóng bay lúc thắng luôn
    bgMusic.currentTime = 0; setTimeout(() => bgMusic.play(), 500);
}

// --- UTILS & EFFECTS ---
startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

function toggleMusic() { if (bgMusic.paused) bgMusic.play(); else bgMusic.pause(); }
function showTutorial() { document.getElementById("tutorialPopup").style.display = "flex"; }
function hideTutorial() { document.getElementById("tutorialPopup").style.display = "none"; }

function launchConfetti(amount) {
    const colors = ["#d81b60", "#8e24aa", "#039be5", "#ffd600", "#00e676"];
    for (let i = 0; i < amount; i++) {
        const c = document.createElement("div");
        c.className = "confetti-piece";
        c.style.background = colors[Math.floor(Math.random()*colors.length)];
        c.style.left = Math.random()*window.innerWidth + "px";
        c.style.top = "-10px";
        c.style.width = Math.random()*10+5+"px";
        c.style.height = Math.random()*10+5+"px";
        c.style.animation = `confetti ${Math.random()*3+2}s linear forwards`;
        document.body.appendChild(c);
        setTimeout(()=>c.remove(), 5000);
    }
}

// Hàm tạo bóng bay (mới thêm)
function createBalloons() {
    // Tạo 15 quả bóng
    for (let i = 0; i < 15; i++) {
      const balloon = document.createElement("div");
      balloon.className = "balloon";
      // Vị trí ngẫu nhiên chiều ngang
      balloon.style.left = `${Math.random() * 90 + 5}%`;
      // Tốc độ bay lên khác nhau
      balloon.style.animationDuration = `${Math.random() * 3 + 4}s`; 
      
      // Màu sắc ngẫu nhiên
      const colors = ["#FF5252", "#FF4081", "#E040FB", "#7C4DFF", "#448AFF", "#69F0AE", "#FFD740"];
      balloon.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      
      // Dây bóng
      const string = document.createElement("div");
      string.className = "balloon-string";
      balloon.appendChild(string);

      document.body.appendChild(balloon);
      
      // Tự xóa sau khi bay xong
      setTimeout(() => {
          balloon.remove();
      }, 7000);
    }
}