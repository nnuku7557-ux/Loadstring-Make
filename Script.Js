// ========== SCRIPT.JS - TERPISAH ==========

// Data dan State
let loggedIn = false;
let currentUser = null;
let scriptHistory = [];

// DOM Elements
const menuBtn = document.getElementById('menuBtn');
const sideMenu = document.getElementById('sideMenu');
const overlay = document.getElementById('overlay');
const loginArea = document.getElementById('loginArea');
const dashboardArea = document.getElementById('dashboardArea');
const userEmailDisplay = document.getElementById('userEmailDisplay');
const logoutBtn = document.getElementById('logoutBtn');
const generateBtn = document.getElementById('generateBtn');
const saveScriptBtn = document.getElementById('saveScriptBtn');
const clearScriptBtn = document.getElementById('clearScriptBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const copyResultBtn = document.getElementById('copyResultBtn');
const resultContent = document.getElementById('resultContent');
const scriptInput = document.getElementById('scriptInput');
const historyList = document.getElementById('historyList');
const scriptCountSpan = document.getElementById('scriptCount');
const lastActiveSpan = document.getElementById('lastActive');
const loadingOverlay = document.getElementById('loadingOverlay');
const toastMsg = document.getElementById('toastMsg');

// ===== FUNGSI UTILITY =====
function showToast(message, isError = false) {
    toastMsg.textContent = message;
    toastMsg.style.display = 'block';
    toastMsg.style.borderLeftColor = isError ? '#FF6B6B' : '#4ECDC4';
    setTimeout(() => {
        toastMsg.style.display = 'none';
    }, 3000);
}

function showLoading() {
    loadingOverlay.style.display = 'flex';
}

function hideLoading() {
    loadingOverlay.style.display = 'none';
}

function saveToLocalStorage() {
    if (currentUser) {
        localStorage.setItem(`nalaneo_history_${currentUser}`, JSON.stringify(scriptHistory));
        localStorage.setItem(`nalaneo_lastactive_${currentUser}`, new Date().toISOString());
        updateStats();
    }
}

function loadFromLocalStorage() {
    if (currentUser) {
        const saved = localStorage.getItem(`nalaneo_history_${currentUser}`);
        if (saved) {
            scriptHistory = JSON.parse(saved);
        } else {
            scriptHistory = [];
        }
        updateStats();
        renderHistory();
    }
}

function updateStats() {
    scriptCountSpan.textContent = scriptHistory.length;
    const lastActive = localStorage.getItem(`nalaneo_lastactive_${currentUser}`);
    if (lastActive) {
        const date = new Date(lastActive);
        lastActiveSpan.textContent = date.toLocaleDateString('id-ID');
    } else {
        lastActiveSpan.textContent = 'Baru pertama';
    }
}

function renderHistory() {
    if (!historyList) return;
    
    if (scriptHistory.length === 0) {
        historyList.innerHTML = '<div class="empty-history">Belum ada riwayat. Generate script untuk menyimpan.</div>';
        return;
    }
    
    historyList.innerHTML = scriptHistory.map((item, index) => `
        <div class="history-item">
            <div class="history-script">${item.preview || item.script.substring(0, 50)}...</div>
            <div class="history-actions">
                <button onclick="loadHistoryScript(${index})"><i class="fas fa-download"></i></button>
                <button onclick="deleteHistoryItem(${index})"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

// Global functions untuk history
window.loadHistoryScript = function(index) {
    const item = scriptHistory[index];
    if (item && item.script) {
        scriptInput.value = item.script;
        showToast('Script dimuat dari riwayat');
    }
};

window.deleteHistoryItem = function(index) {
    scriptHistory.splice(index, 1);
    saveToLocalStorage();
    renderHistory();
    showToast('Riwayat dihapus');
};

function saveCurrentScript() {
    const script = scriptInput.value.trim();
    if (!script) {
        showToast('Tidak ada script untuk disimpan', true);
        return;
    }
    
    scriptHistory.unshift({
        script: script,
        preview: script.substring(0, 40),
        date: new Date().toISOString()
    });
    
    // Batasi riwayat maksimal 20
    if (scriptHistory.length > 20) scriptHistory.pop();
    
    saveToLocalStorage();
    renderHistory();
    showToast('Script berhasil disimpan!');
}

function generateLoadstring() {
    let scriptContent = scriptInput.value.trim();
    if (!scriptContent) {
        showToast('Masukkan script terlebih dahulu!', true);
        return;
    }
    
    showLoading();
    
    setTimeout(() => {
        const mode = document.querySelector('input[name="mode"]:checked').value;
        let finalScript = "";
        let rawUrl = "";
        
        if (mode === "observasi") {
            // Base64 encoding
            let encoded = btoa(unescape(encodeURIComponent(scriptContent)));
            rawUrl = `https://raw.githubusercontent.com/NalaNeo/scriptdb/main/raw.lua?code=${encoded.substring(0, 100)}...`;
            finalScript = `loadstring(game:HttpGet("${rawUrl}"))()`;
        } 
        else if (mode === "minify") {
            // Minify sederhana: hapus komentar dan spasi berlebih
            let minified = scriptContent
                .replace(/--.*$/gm, '')
                .replace(/\s+/g, ' ')
                .trim();
            let encoded = btoa(unescape(encodeURIComponent(minified)));
            rawUrl = `https://raw.githubusercontent.com/NalaNeo/scriptdb/main/minify.lua?data=${encoded.substring(0, 100)}`;
            finalScript = `loadstring(game:HttpGet("${rawUrl}"))()`;
        }
        else {
            // Raw biasa
            rawUrl = `https://raw.githubusercontent.com/NalaNeo/Storage/main/script_${Date.now()}.lua`;
            finalScript = `loadstring(game:HttpGet("${rawUrl}"))()`;
        }
        
        resultContent.innerHTML = `<code style="word-break:break-all;">${escapeHtml(finalScript)}</code>`;
        copyResultBtn.style.display = 'inline-block';
        
        // Simpan otomatis ke riwayat
        saveCurrentScript();
        
        hideLoading();
        showToast('Loadstring berhasil digenerate!');
    }, 800);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function copyToClipboard() {
    const text = resultContent.innerText;
    navigator.clipboard.writeText(text).then(() => {
        showToast('Berhasil disalin ke clipboard!');
    }).catch(() => {
        showToast('Gagal menyalin', true);
    });
}

function clearScript() {
    scriptInput.value = '';
    showToast('Script dibersihkan');
}

function clearAllHistory() {
    if (confirm('Hapus semua riwayat script?')) {
        scriptHistory = [];
        saveToLocalStorage();
        renderHistory();
        showToast('Semua riwayat dihapus');
    }
}

// ===== LOGIN FUNCTIONS =====
function showDashboard() {
    loginArea.style.display = 'none';
    dashboardArea.style.display = 'block';
    loggedIn = true;
    if (currentUser) {
        userEmailDisplay.textContent = currentUser;
    }
    loadFromLocalStorage();
}

function logout() {
    loggedIn = false;
    currentUser = null;
    loginArea.style.display = 'flex';
    dashboardArea.style.display = 'none';
    localStorage.removeItem('nalaneo_current_user');
    showToast('Anda telah logout');
}

// Simulasi OTP Email
let currentOtp = "";
function sendOtpEmail() {
    const email = document.getElementById('emailInput').value.trim();
    if (!email.includes('@') || !email.includes('.')) {
        showToast('Email tidak valid', true);
        return;
    }
    
    currentOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const demoMsg = document.getElementById('demoTokenMsg');
    demoMsg.innerHTML = `🔐 DEMO: Kode OTP Anda: <strong>${currentOtp}</strong> (Simulasi)`;
    document.getElementById('otpSection').style.display = 'block';
    console.log(`[OTP] Kode untuk ${email}: ${currentOtp}`);
    showToast('Kode verifikasi dikirim (cek alert/console)');
}

function verifyOtp() {
    const entered = document.getElementById('otpCode').value;
    if (entered === currentOtp && currentOtp !== "") {
        currentUser = document.getElementById('emailInput').value.trim();
        localStorage.setItem('nalaneo_current_user', currentUser);
        showDashboard();
    } else {
        showToast('Kode OTP salah!', true);
    }
}

function socialLogin(provider) {
    currentUser = `${provider}_user_${Date.now()}@demo.com`;
    localStorage.setItem('nalaneo_current_user', currentUser);
    showDashboard();
    showToast(`Login dengan ${provider} berhasil!`);
}

// ===== MENU FUNCTIONS =====function closeMenu() {
    sideMenu.classList.remove('open');
    overlay.style.display = 'none';
}

function openMenu() {
    sideMenu.classList.add('open');
    overlay.style.display = 'block';
}

// ===== EVENT LISTENERS =====
menuBtn.onclick = () => {
    if (sideMenu.classList.contains('open')) closeMenu();
    else openMenu();
};
overlay.onclick = closeMenu;

// Social Links
document.getElementById('waLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    const waNum = prompt('Masukkan nomor WhatsApp Anda:', '628123456789');
    if (waNum) showToast(`WhatsApp: ${waNum}`);
});
document.getElementById('dcLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    const dcLink = prompt('Masukkan link Discord server:', 'https://discord.gg/nalaneo');
    if (dcLink) showToast(`Discord: ${dcLink}`);
});
document.getElementById('ttLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.open('https://tiktok.com/@nalaneo_official', '_blank');
});

// Theme Toggle
document.getElementById('themeToggle')?.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
    showToast('Mode tema diubah');
});

// Login Buttons
document.getElementById('googleLogin')?.addEventListener('click', () => socialLogin('Google'));
document.getElementById('githubLogin')?.addEventListener('click', () => socialLogin('GitHub'));
document.getElementById('sendOtpBtn')?.addEventListener('click', sendOtpEmail);
document.getElementById('verifyOtpBtn')?.addEventListener('click', verifyOtp);
logoutBtn?.addEventListener('click', logout);

// Dashboard Actions
generateBtn?.addEventListener('click', generateLoadstring);
saveScriptBtn?.addEventListener('click', saveCurrentScript);
clearScriptBtn?.addEventListener('click', clearScript);
clearHistoryBtn?.addEventListener('click', clearAllHistory);
copyResultBtn?.addEventListener('click', copyToClipboard);

// Cek session login saat load
window.onload = () => {
    const savedUser = localStorage.getItem('nalaneo_current_user');
    if (savedUser) {
        currentUser = savedUser;
        showDashboard();
    }
};