// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBJrQj9qT0Y4YjBN4PEEqR-7DlSZTSeqDs",
  authDomain: "agroconnect-c486e.firebaseapp.com",
  databaseURL: "https://agroconnect-c486e-default-rtdb.firebaseio.com", 
  projectId: "agroconnect-c486e",
  storageBucket: "agroconnect-c486e.firebasestorage.app",
  messagingSenderId: "1081786314280",
  appId: "1:1081786314280:web:ee14e70805d4a94b534f1d",
  measurementId: "G-RXD9Q0B2D9"
};

// Initialize Firebase SDK via Global Namespace (Compat Library)
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const auth = firebase.auth();
let currentUser = null;

// Data Models and Mocks
const marketData = [
    { name: "Wheat", price: 22.5, unit: "per kg", trend: "up" },
    { name: "Rice", price: 35.0, unit: "per kg", trend: "stable" },
    { name: "Cotton", price: 55.0, unit: "per kg", trend: "down" },
    { name: "Maize", price: 18.0, unit: "per kg", trend: "up" },
    { name: "Sugarcane", price: 3.5, unit: "per kg", trend: "stable" },
    { name: "Onion", price: 15.0, unit: "per kg", trend: "up" }
];

document.addEventListener("DOMContentLoaded", () => {
    initAuth();
    fetchWeather();
    renderMarket();
    renderChart();
    listenToMarketplace();
    
    // New Initializations
    loadThemePreference();
    renderTasks();
    renderSchemes();
    listenToForum();
    
    setupEventListeners();
});

function setupEventListeners() {
    // Navigation Tabs
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Find closest parent button in case the icon receives the click
            const target = btn.closest('.nav-item').getAttribute('data-target');
            switchTab(target);
        });
    });

    // Crop Recommender
    document.getElementById("btn-get-crops").addEventListener("click", getCrops);

    // Modal
    document.getElementById("btn-open-sell-modal").addEventListener("click", () => {
        document.getElementById('sell-modal').classList.add('active');
    });
    
    document.getElementById("btn-cancel-sell").addEventListener("click", () => {
        document.getElementById('sell-modal').classList.remove('active');
    });

    // Add Product
    document.getElementById("btn-add-product").addEventListener("click", addProduct);

    // Auth Listeners
    document.getElementById("btn-login").addEventListener("click", handleLogin);
    document.getElementById("btn-signup").addEventListener("click", handleSignup);
    document.getElementById("btn-logout").addEventListener("click", handleLogout);

    // New Interactive Features
    document.getElementById("btn-dark-mode").addEventListener("click", toggleDarkMode);
    document.getElementById("btn-diagnose").addEventListener("click", diagnoseCrop);
    document.getElementById("btn-add-task").addEventListener("click", addTask);

    // Forum Listeners
    document.getElementById("btn-open-forum-modal").addEventListener("click", () => {
        document.getElementById('forum-modal').classList.add('active');
    });
    document.getElementById("btn-cancel-forum").addEventListener("click", () => {
        document.getElementById('forum-modal').classList.remove('active');
    });
    document.getElementById("btn-post-forum").addEventListener("click", postQuestion);

    // Scheme logic
    document.getElementById("btn-close-scheme").addEventListener("click", () => {
        document.getElementById('scheme-modal').classList.remove('active');
    });
}

function initAuth() {
    auth.onAuthStateChanged((user) => {
        const loginView = document.getElementById("login-view");
        const btnLogout = document.getElementById("btn-logout");
        if (user) {
            currentUser = user;
            loginView.style.display = "none";
            btnLogout.style.display = "block";
        } else {
            currentUser = null;
            loginView.style.display = "flex";
            btnLogout.style.display = "none";
        }
    });
}

function showAuthError(msg) {
    const err = document.getElementById("auth-error");
    err.innerText = msg;
    err.style.display = "block";
}

async function handleLogin() {
    const email = document.getElementById("login-email").value;
    const pass = document.getElementById("login-password").value;
    if (!email || !pass) return showAuthError("Please enter email and password");
    
    document.getElementById("btn-login").innerText = "Logging in...";
    try {
        await auth.signInWithEmailAndPassword(email, pass);
    } catch (e) {
        showAuthError(e.message);
    } finally {
        document.getElementById("btn-login").innerText = "Login";
    }
}

async function handleSignup() {
    const email = document.getElementById("login-email").value;
    const pass = document.getElementById("login-password").value;
    if (!email || !pass) return showAuthError("Please enter email and password");
    
    document.getElementById("btn-signup").innerText = "Creating...";
    try {
        await auth.createUserWithEmailAndPassword(email, pass);
    } catch (e) {
        showAuthError(e.message);
    } finally {
        document.getElementById("btn-signup").innerText = "Create New Account";
    }
}

async function handleLogout() {
    await auth.signOut();
}

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
    document.getElementById(`tab-${tabId}`).classList.add('active');
    
    const activeNav = document.getElementById(`nav-btn-${tabId}`);
    if (activeNav) {
        activeNav.classList.add('active');
        activeNav.parentElement.parentElement.scrollLeft = activeNav.offsetLeft - (activeNav.parentElement.parentElement.offsetWidth / 2) + (activeNav.offsetWidth / 2);
    }
}

function fetchWeather() {
    if ("geolocation" in navigator) {
        document.getElementById("weather-location").innerText = "Locating...";
        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            try {
                // Reverse Geocoding
                const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
                const geoData = await geoRes.json();
                const city = geoData.address.city || geoData.address.town || geoData.address.village || geoData.address.county || "Your Location";
                
                // Fetch Weather Data (Open-Meteo)
                const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=relativehumidity_2m`);
                const weatherData = await weatherRes.json();
                
                const temp = weatherData.current_weather.temperature;
                const wind = weatherData.current_weather.windspeed;
                const humidity = weatherData.hourly.relativehumidity_2m[0]; // approximate current

                document.getElementById("weather-location").innerText = city;
                document.getElementById("weather-temp").innerText = `${temp}°C`;
                document.getElementById("weather-condition").innerText = `Wind: ${wind} km/h`;
                document.getElementById("weather-humidity").innerText = `Humidity: ${humidity}%`;
                
                let advisory = "Favorable conditions for routine activities.";
                if (temp > 35) advisory = "High temperature alert. Ensure adequate irrigation.";
                else if (temp < 15) advisory = "Cool conditions. Protect sensitive crops.";
                else if (wind > 20) advisory = "Strong winds. Not ideal for pesticide spraying.";
                document.getElementById("weather-advisory").innerText = advisory;

            } catch (error) {
                console.error("Error fetching weather:", error);
                document.getElementById("weather-location").innerText = "Location Unknown";
            }
        }, (error) => {
            console.error("Geolocation denied", error);
            document.getElementById("weather-location").innerText = "Permission Denied";
            document.getElementById("weather-condition").innerText = "Enable location access.";
        });
    } else {
        document.getElementById("weather-location").innerText = "Not Supported";
    }
}

function getCrops() {
    const soil = document.getElementById("soil-input").value.toLowerCase();
    const season = document.getElementById("season-input").value.toLowerCase();
    const container = document.getElementById("crop-results");
    
    let results = [];
    if (soil.includes("loam")) results = [{n: "Cotton", r: "Great for summer season."}, {n: "Wheat", r: "Requires cool climate condition."}];
    else if (soil.includes("clay")) results = [{n: "Rice", r: "Excellent for clay soil water retention."}];
    else results = [{n: "Millet", r: "Hardy crop for most soils."}, {n: "Groundnut", r: "Grows well in sandy soils."}];

    container.innerHTML = results.map(c => `
        <div class="card-item glass">
            <h3>${c.n}</h3>
            <p style="color: var(--text-muted); margin-top: 4px; font-size: 0.9rem;">${c.r}</p>
        </div>
    `).join("");
}

function renderMarket() {
    const container = document.getElementById("market-list");
    container.innerHTML = marketData.map(item => {
        const trendIcon = item.trend === "up" ? "trending_up" : item.trend === "down" ? "trending_down" : "trending_flat";
        const trendClass = `trend-${item.trend}`;
        
        return `
        <div class="card-item glass" style="display: flex; justify-content: space-between; align-items: center;">
            <div>
                <h3>${item.name}</h3>
                <span class="price-text">₹${item.price} ${item.unit}</span>
            </div>
            <span class="material-icons-round ${trendClass}" style="font-size: 32px;">${trendIcon}</span>
        </div>
        `;
    }).join("");
}

let marketChart;
function renderChart() {
    const ctx = document.getElementById('marketChart').getContext('2d');
    marketChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [
                {
                    label: 'Wheat (₹/kg)',
                    data: [20, 21, 21.5, 23, 22.5, 22.5],
                    borderColor: '#15803d',
                    backgroundColor: 'rgba(21, 128, 61, 0.1)',
                    tension: 0.3,
                    fill: true
                },
                {
                    label: 'Rice (₹/kg)',
                    data: [32, 33, 33, 34, 34.5, 35],
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    tension: 0.3,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

// === FIREBASE DATABASE LOGIC (Compat Global Version) ===
function listenToMarketplace() {
    const productsRef = db.ref("products");
    
    // on() listens to live changes in the database
    productsRef.on("value", (snapshot) => {
        const container = document.getElementById("product-list");
        if (!snapshot.exists()) {
            container.innerHTML = "<p style='text-align:center; padding: 20px; color: var(--text-muted);'>No products listed yet. Be the first!</p>";
            return;
        }

        let html = "";
        const data = snapshot.val();
        
        // Convert to array and sort by newest first (descending timestamp)
        const productsArray = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
        })).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

        productsArray.forEach((p) => {
            const imgTag = p.imageUrl ? `<img src="${p.imageUrl}" style="width:100%; height:160px; object-fit:cover; border-radius:12px; margin: 8px 0;">` : '';
            html += `
            <div class="card-item glass">
                <div style="display: flex; justify-content: space-between;">
                    <h3>${p.name || 'Unnamed'}</h3>
                    <span class="price-text">₹${p.price || 0}</span>
                </div>
                ${imgTag}
                <p style="color: var(--text-muted); margin: 8px 0; font-size: 0.9rem;">${p.desc}</p>
                <hr style="margin: 10px 0;">
                <small style="font-weight: 600;">Seller: ${p.seller}</small>
            </div>
            `;
        });
        container.innerHTML = html;
    }, (error) => {
        console.error("Firebase error:", error);
        if (error.message.includes('Permission denied')) {
            document.getElementById("product-list").innerHTML = `<p style='color:red; text-align:center;'>Database Permission Denied. Is your Realtime Database set to Test Mode?</p>`;
        } else {
            document.getElementById("product-list").innerHTML = `<p style='color:red; text-align:center;'>Database not connected yet.</p>`;
        }
    });
}

async function addProduct() {
    const name = document.getElementById("prod-name").value;
    const desc = document.getElementById("prod-desc").value;
    const priceStr = document.getElementById("prod-price").value;
    const fileInput = document.getElementById("prod-image");
    const seller = currentUser ? (currentUser.displayName || currentUser.email.split('@')[0]) : "Anonymous";

    if (!name || !priceStr) return alert("Fill required fields");

    const btn = document.getElementById("btn-add-product");
    btn.innerText = "Listing...";
    btn.disabled = true;

    try {
        let imageUrl = "";
        if (fileInput.files.length > 0) {
            const file = fileInput.files[0];
            // Convert the image to a Base64 string to store directly in the Realtime Database
            imageUrl = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.readAsDataURL(file);
            });
        }

        const productsRef = db.ref("products");
        // push() generates a unique ID sequentially
        await productsRef.push({
            name: name,
            desc: desc,
            price: Number(priceStr),
            seller: seller,
            imageUrl: imageUrl,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        
        document.getElementById("sell-modal").classList.remove("active");
        
        // reset inputs
        document.getElementById("prod-name").value = "";
        document.getElementById("prod-desc").value = "";
        document.getElementById("prod-price").value = "";
        document.getElementById("prod-image").value = "";
        
    } catch (e) {
        console.error("Error adding product: ", e);
        alert("Failed to save product to Firebase. Error: " + e.message);
    } finally {
        btn.innerText = "List Item";
        btn.disabled = false;
    }
}

// === NEW INTERACTIVE FEATURES ===

// 1. Dark Mode
function toggleDarkMode() {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.body.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
        document.getElementById('dark-mode-icon').innerText = 'dark_mode';
    } else {
        document.body.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        document.getElementById('dark-mode-icon').innerText = 'light_mode';
    }
}

function loadThemePreference() {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        document.getElementById('dark-mode-icon').innerText = 'light_mode';
    }
}

// 2. Interactive Diagnosis
function diagnoseCrop() {
    const symptom = document.getElementById('symptom-select').value;
    const container = document.getElementById('diagnosis-results');
    
    if (!symptom) {
        container.innerHTML = '<p style="color:var(--text-muted);">Please select a symptom.</p>';
        return;
    }
    
    const db = {
        'yellow_leaves': {d: 'Nitrogen Deficiency', t: 'Apply nitrogen-rich fertilizers (e.g., Urea). Ensure proper watering.'},
        'brown_spots': {d: 'Fungal Infection (Blight)', t: 'Apply copper-based fungicides. Remove affected leaves immediately to stop spreading.'},
        'wilting': {d: 'Root Rot or Severe Drought', t: 'Check soil moisture. If extremely wet, improve drainage. If dry, implement deep watering schedule.'},
        'white_powder': {d: 'Powdery Mildew', t: 'Apply sulfur-based fungicides and trim dense foliage to improve air circulation.'}
    };
    
    const res = db[symptom];
    container.innerHTML = `
        <div class="card-item glass" style="border-left: 4px solid var(--primary);">
            <h3 style="color: var(--primary);">Diagnosis: ${res.d}</h3>
            <p style="margin-top: 8px; font-size: 0.95rem;"><strong>Treatment:</strong> ${res.t}</p>
        </div>
    `;
}

// 3. Farm Planner (To-Do)
let tasks = JSON.parse(localStorage.getItem('farm_tasks')) || [];

function addTask() {
    const title = document.getElementById('task-input').value;
    const date = document.getElementById('task-date').value;
    if (!title) return;
    
    tasks.push({ id: Date.now(), title, date, completed: false });
    localStorage.setItem('farm_tasks', JSON.stringify(tasks));
    document.getElementById('task-input').value = '';
    document.getElementById('task-date').value = '';
    renderTasks();
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        localStorage.setItem('farm_tasks', JSON.stringify(tasks));
        renderTasks();
    }
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    localStorage.setItem('farm_tasks', JSON.stringify(tasks));
    renderTasks();
}

// Ensure these functions can be called from inline onclick attributes created in renderTasks
window.toggleTask = toggleTask;
window.deleteTask = deleteTask;

function renderTasks() {
    const container = document.getElementById('task-list');
    if (tasks.length === 0) {
        container.innerHTML = '<p style="color:var(--text-muted); text-align:center;">No upcoming activities.</p>';
        return;
    }
    
    container.innerHTML = tasks.sort((a,b) => a.completed - b.completed).map(t => `
        <div class="card-item glass" style="display: flex; justify-content: space-between; align-items: center; opacity: ${t.completed ? '0.6' : '1'};">
            <div>
                <h3 style="text-decoration: ${t.completed ? 'line-through' : 'none'};">${t.title}</h3>
                ${t.date ? `<small style="color: var(--text-muted);">${t.date}</small>` : ''}
            </div>
            <div style="display:flex; gap:8px;">
                <button onclick="toggleTask(${t.id})" class="btn-fab" style="width:36px; height:36px; background: ${t.completed ? '#6b7280' : 'var(--primary)'};">
                    <span class="material-icons-round" style="font-size:18px;">check</span>
                </button>
                <button onclick="deleteTask(${t.id})" class="btn-fab" style="width:36px; height:36px; background: #dc2626;">
                    <span class="material-icons-round" style="font-size:18px;">delete</span>
                </button>
            </div>
        </div>
    `).join('');
}

// 4. Government Schemes
const schemesData = [
    { id: 1, title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)', desc: 'Crop insurance scheme mitigating financial risk from crop failure due to natural calamities, pests or diseases.', elig: 'All farmers including sharecroppers and tenant farmers growing notified crops.' },
    { id: 2, title: 'PM-KISAN Samman Nidhi', desc: 'Direct income support of ₹6,000 per year given to farmer families.', elig: 'Small and marginal farmer families with cultivable landholding.' },
    { id: 3, title: 'Solar Pump Subsidy (KUSUM)', desc: 'Provides heavy subsidy on setting up standalone solar pumps for irrigation.', elig: 'Individual farmers, cooperatives, panchayats.' }
];

function renderSchemes() {
    const container = document.getElementById('scheme-list');
    container.innerHTML = schemesData.map(s => `
        <div class="card-item glass">
            <h3>${s.title}</h3>
            <p style="color: var(--text-muted); margin: 8px 0; font-size: 0.9rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${s.desc}</p>
            <button class="btn-text" style="color: var(--primary); padding: 0; margin-top: 8px;" onclick="openScheme(${s.id})">Read More</button>
        </div>
    `).join('');
}

function openScheme(id) {
    const scheme = schemesData.find(s => s.id === id);
    if (scheme) {
        document.getElementById('scheme-modal-title').innerText = scheme.title;
        document.getElementById('scheme-modal-desc').innerText = scheme.desc;
        document.getElementById('scheme-modal-eligibility').innerText = scheme.elig;
        document.getElementById('scheme-modal').classList.add('active');
    }
}
window.openScheme = openScheme;

// 5. Community Forum (Firebase)
function listenToForum() {
    const forumRef = db.ref("forum");
    forumRef.on("value", (snapshot) => {
        const container = document.getElementById("forum-list");
        if (!snapshot.exists()) {
            container.innerHTML = "<p style='text-align:center; padding: 20px; color: var(--text-muted);'>No questions yet. Be the first to ask!</p>";
            return;
        }

        let html = "";
        const data = snapshot.val();
        
        const qArray = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
        })).sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0)); // Sort by upvotes

        qArray.forEach((q) => {
            html += `
            <div class="card-item glass">
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div style="flex: 1;">
                        <h3 style="margin-bottom: 6px;">${q.title}</h3>
                        <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 8px;">${q.desc}</p>
                        <small style="font-weight: 600;">Asked by: ${q.author}</small>
                    </div>
                    <div style="display: flex; flex-direction: column; align-items: center; margin-left: 12px;">
                        <button class="btn-text" style="padding: 4px;" onclick="upvoteQuestion('${q.id}', ${q.upvotes || 0})">
                            <span class="material-icons-round" style="color: var(--primary);">thumb_up</span>
                        </button>
                        <strong>${q.upvotes || 0}</strong>
                    </div>
                </div>
            </div>
            `;
        });
        container.innerHTML = html;
    }, (error) => {
        console.error("Firebase error (forum):", error);
    });
}
window.upvoteQuestion = upvoteQuestion;

function upvoteQuestion(id, currentVotes) {
    db.ref("forum/" + id).update({
        upvotes: currentVotes + 1
    });
}

async function postQuestion() {
    const title = document.getElementById("forum-q-title").value;
    const desc = document.getElementById("forum-q-desc").value;
    const author = currentUser ? (currentUser.displayName || currentUser.email.split('@')[0]) : "Anonymous";

    if (!title || !desc) return alert("Fill required fields");

    const btn = document.getElementById("btn-post-forum");
    btn.innerText = "Posting...";
    btn.disabled = true;

    try {
        await db.ref("forum").push({
            title: title,
            desc: desc,
            author: author,
            upvotes: 0,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        
        document.getElementById("forum-modal").classList.remove("active");
        document.getElementById("forum-q-title").value = "";
        document.getElementById("forum-q-desc").value = "";
        
    } catch (e) {
        console.error("Error posting question: ", e);
        alert("Failed to save to Firebase.");
    } finally {
        btn.innerText = "Post Question";
        btn.disabled = false;
    }
}
