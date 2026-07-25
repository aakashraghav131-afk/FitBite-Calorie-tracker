// FitBite Main Application Logic
// Uses window.FOOD_DATABASE & window.SCANNER_PRESETS from db.js

const STORAGE_KEYS = {
  PROFILE: 'fitbite_user_profile',
  LOGS: 'fitbite_food_logs',
  THEME: 'fitbite_theme'
};

let userProfile = null;
let foodLogs = [];
let selectedFoodItem = null;
let historyChartInstance = null;

// Default initial profile
const DEFAULT_PROFILE = {
  name: "Alex Reed",
  email: "alex.reed@fitbite.app",
  avatar: "AR",
  goal: "lose", // 'lose', 'maintain', 'gain'
  gender: "male",
  age: 25,
  height: 175, // cm
  weight: 74, // kg
  goalWeight: 68, // kg
  activity: 1.375,
  targetCal: 2150,
  targetP: 134,
  targetC: 268,
  targetF: 60
};

// Seed sample log items
const SEED_LOGS = [
  {
    id: "seed_1",
    date: getFormattedDate(0),
    meal: "Breakfast",
    name: "Roti / Chapati (Whole Wheat)",
    quantity: 2,
    unit: "roti",
    grams: 80,
    calories: 208,
    protein: 7.2,
    carbs: 41.6,
    fat: 2.8
  },
  {
    id: "seed_2",
    date: getFormattedDate(0),
    meal: "Breakfast",
    name: "Toned Milk (3% Fat)",
    quantity: 1,
    unit: "cup",
    grams: 240,
    calories: 144,
    protein: 7.7,
    carbs: 11.5,
    fat: 7.2
  },
  {
    id: "seed_3",
    date: getFormattedDate(0),
    meal: "Lunch",
    name: "Dal Tadka / Yellow Dal",
    quantity: 1,
    unit: "bowl",
    grams: 150,
    calories: 142,
    protein: 8.7,
    carbs: 20.2,
    fat: 4.2
  },
  {
    id: "seed_4",
    date: getFormattedDate(0),
    meal: "Lunch",
    name: "Steamed White Rice",
    quantity: 1,
    unit: "bowl",
    grams: 150,
    calories: 195,
    protein: 4.0,
    carbs: 42.3,
    fat: 0.4
  },
  { id: "seed_p1", date: getFormattedDate(-1), meal: "Lunch", name: "Chicken Biryani", quantity: 1, unit: "plate", grams: 300, calories: 585, protein: 34.5, carbs: 66, fat: 21.6 },
  { id: "seed_p2", date: getFormattedDate(-1), meal: "Dinner", name: "Roti", quantity: 3, unit: "roti", grams: 120, calories: 312, protein: 10.8, carbs: 62.4, fat: 4.2 },
  { id: "seed_p3", date: getFormattedDate(-2), meal: "Lunch", name: "Paneer Butter Masala", quantity: 1, unit: "bowl", grams: 180, calories: 378, protein: 15.3, carbs: 13, fat: 30.6 },
  { id: "seed_p4", date: getFormattedDate(-3), meal: "Breakfast", name: "Masala Dosa", quantity: 1, unit: "piece", grams: 160, calories: 328, protein: 6.7, carbs: 52, fat: 11.2 },
  { id: "seed_p5", date: getFormattedDate(-4), meal: "Dinner", name: "Egg Bhurji", quantity: 1, unit: "plate", grams: 180, calories: 302, protein: 20.1, carbs: 4.3, fat: 22.5 }
];

function getFormattedDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  initEventListeners();
  checkAuthAndNavigate();
});

function loadState() {
  try {
    const savedProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (savedProfile) {
      userProfile = JSON.parse(savedProfile);
    }

    const savedLogs = localStorage.getItem(STORAGE_KEYS.LOGS);
    if (savedLogs) {
      foodLogs = JSON.parse(savedLogs);
    } else {
      foodLogs = [...SEED_LOGS];
      saveLogs();
    }

    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeButtonText(savedTheme);
  } catch (err) {
    console.warn("Storage load error:", err);
  }
}

function saveProfile() {
  try { localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(userProfile)); } catch (e) { console.error(e); }
}

function saveLogs() {
  try { localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(foodLogs)); } catch (e) { console.error(e); }
}

// --- BMR & TDEE CALCULATION ENGINE ---
function calculateNutritionTargets(profile) {
  const w = parseFloat(profile.weight) || 70;
  const h = parseFloat(profile.height) || 175;
  const a = parseInt(profile.age) || 25;
  const act = parseFloat(profile.activity) || 1.375;

  let bmr = (10 * w) + (6.25 * h) - (5 * a);
  if (profile.gender === 'male') {
    bmr += 5;
  } else {
    bmr -= 161;
  }

  let tdee = bmr * act;
  let targetCal = tdee;

  if (profile.goal === 'lose') {
    targetCal = tdee - 500;
  } else if (profile.goal === 'gain') {
    targetCal = tdee + 400;
  }

  targetCal = Math.round(targetCal);

  const targetP = Math.round((targetCal * 0.25) / 4);
  const targetC = Math.round((targetCal * 0.50) / 4);
  const targetF = Math.round((targetCal * 0.25) / 9);

  return { bmr: Math.round(bmr), tdee: Math.round(tdee), targetCal, targetP, targetC, targetF };
}

// --- ROUTING & VISIBILITY CONTROL ---
function checkAuthAndNavigate() {
  if (!userProfile) {
    showScreen('screen-login');
  } else {
    showScreen('screen-home');
  }
}

function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const targetScreen = document.getElementById(screenId);
  if (targetScreen) targetScreen.classList.add('active');

  const bottomNav = document.getElementById('main-bottom-nav');
  const quickBar = document.getElementById('bottom-quick-bar');

  if (screenId === 'screen-login' || screenId === 'screen-onboarding') {
    if (bottomNav) bottomNav.style.display = 'none';
    if (quickBar) quickBar.style.display = 'none';
    return;
  }

  if (bottomNav) bottomNav.style.display = 'flex';

  document.querySelectorAll('.nav-item').forEach(item => {
    if (item.getAttribute('data-target') === screenId) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  if (screenId === 'screen-home') {
    if (quickBar) quickBar.style.display = 'flex';
    renderDashboard();
  } else {
    if (quickBar) quickBar.style.display = 'none';
  }

  if (screenId === 'screen-history') {
    renderHistoryScreen();
  } else if (screenId === 'screen-settings') {
    renderSettingsScreen();
  }
}

// --- DASHBOARD RENDERER ---
function renderDashboard() {
  if (!userProfile) return;

  const initials = (userProfile.name || "Alex Reed").split(' ').map(n=>n[0]).join('').toUpperCase().substring(0, 2);
  document.getElementById('home-avatar').textContent = initials;
  document.getElementById('home-user-name').textContent = userProfile.name || "Alex Reed";
  
  const goalLabel = userProfile.goal === 'lose' ? 'Lose Weight' : (userProfile.goal === 'gain' ? 'Gain Weight' : 'Maintain Goal');
  document.getElementById('home-goal-badge').textContent = goalLabel;
  
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  document.getElementById('home-today-date').textContent = new Date().toLocaleDateString('en-US', options);

  const todayStr = getFormattedDate(0);
  const todayLogs = foodLogs.filter(log => log.date === todayStr);

  let eatenCal = 0, eatenP = 0, eatenC = 0, eatenF = 0;
  todayLogs.forEach(item => {
    eatenCal += item.calories;
    eatenP += item.protein;
    eatenC += item.carbs;
    eatenF += item.fat;
  });

  eatenCal = Math.round(eatenCal);
  eatenP = Math.round(eatenP);
  eatenC = Math.round(eatenC);
  eatenF = Math.round(eatenF);

  document.getElementById('val-cal-eaten').textContent = eatenCal.toLocaleString();
  document.getElementById('val-cal-target').textContent = (userProfile.targetCal || 2200).toLocaleString();

  document.getElementById('val-protein-eaten').textContent = eatenP;
  document.getElementById('val-protein-target').textContent = userProfile.targetP || 110;

  document.getElementById('val-carbs-eaten').textContent = eatenC;
  document.getElementById('val-carbs-target').textContent = userProfile.targetC || 275;

  document.getElementById('val-fat-eaten').textContent = eatenF;
  document.getElementById('val-fat-target').textContent = userProfile.targetF || 73;

  const calRatio = eatenCal / (userProfile.targetCal || 2200);
  const calPercent = Math.min(Math.round(calRatio * 100), 100);
  const barCalFill = document.getElementById('bar-cal-fill');
  const overTag = document.getElementById('cal-over-tag');

  barCalFill.style.width = `${calPercent}%`;
  barCalFill.classList.remove('bar-red', 'bar-yellow', 'bar-green', 'bar-blue');

  if (calRatio < 0.45) {
    barCalFill.classList.add('bar-red');
    overTag.style.display = 'none';
  } else if (calRatio < 0.85) {
    barCalFill.classList.add('bar-yellow');
    overTag.style.display = 'none';
  } else if (calRatio <= 1.05) {
    barCalFill.classList.add('bar-green');
    overTag.style.display = 'none';
  } else {
    barCalFill.classList.add('bar-blue');
    const overAmount = eatenCal - userProfile.targetCal;
    overTag.textContent = `+${overAmount} Over`;
    overTag.style.display = 'inline-block';
  }

  const pPercent = Math.min(Math.round((eatenP / (userProfile.targetP || 110)) * 100), 100);
  const cPercent = Math.min(Math.round((eatenC / (userProfile.targetC || 275)) * 100), 100);
  const fPercent = Math.min(Math.round((eatenF / (userProfile.targetF || 73)) * 100), 100);

  document.getElementById('bar-protein-fill').style.width = `${pPercent}%`;
  document.getElementById('bar-carbs-fill').style.width = `${cPercent}%`;
  document.getElementById('bar-fat-fill').style.width = `${fPercent}%`;

  renderMealTimeline(todayLogs);
}

// --- MEAL TIMELINE RENDERER ---
function renderMealTimeline(todayLogs) {
  const container = document.getElementById('meals-timeline-container');
  if (!container) return;
  container.innerHTML = '';

  const meals = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

  meals.forEach(meal => {
    const mealItems = todayLogs.filter(item => item.meal === meal);
    const mealCal = Math.round(mealItems.reduce((sum, i) => sum + i.calories, 0));

    const mealGroup = document.createElement('div');
    mealGroup.className = 'meal-group';

    let itemsHtml = '';
    if (mealItems.length === 0) {
      itemsHtml = `<div style="font-size: 12px; color: var(--text-light); padding: 8px 12px; font-style: italic;">No foods logged yet</div>`;
    } else {
      itemsHtml = mealItems.map(item => `
        <div class="food-item-card">
          <div>
            <div class="food-info-title">${item.name}</div>
            <div class="food-info-sub">${item.quantity} ${item.unit} (${item.grams}g) | P:${Math.round(item.protein)}g C:${Math.round(item.carbs)}g F:${Math.round(item.fat)}g</div>
          </div>
          <div class="food-item-right">
            <span class="food-calories-badge">${Math.round(item.calories)} kcal</span>
            <button class="btn-delete-item" data-id="${item.id}" title="Delete item">&times;</button>
          </div>
        </div>
      `).join('');
    }

    mealGroup.innerHTML = `
      <div class="meal-header">
        <span>${meal}</span>
        <span style="color: var(--primary-blue);">${mealCal} kcal</span>
      </div>
      <div class="meal-items-list">${itemsHtml}</div>
    `;

    container.appendChild(mealGroup);
  });

  container.querySelectorAll('.btn-delete-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const logId = e.target.getAttribute('data-id');
      foodLogs = foodLogs.filter(l => l.id !== logId);
      saveLogs();
      renderDashboard();
    });
  });
}

// --- NATURAL LANGUAGE FOOD PARSER (NLP ENGINE) ---
function parseNaturalLanguageFoodInput(rawInput) {
  const query = rawInput.toLowerCase().trim();
  if (!query) return null;

  const db = window.FOOD_DATABASE || [];

  // Regex to extract quantity, unit, and food string e.g. "100 gm egg bhurji", "2 roti", "200 ml milk"
  const nlpRegex = /^(\d+(?:\.\d+)?)\s*(gm|g|kg|ml|roti|rotis|piece|pieces|cup|cups|bowl|bowls|plate|plates|scoop|scoops|tbsp)?\s*(.+)$/i;
  const match = query.match(nlpRegex);

  let parsedQty = 1;
  let parsedUnit = null;
  let foodSearchTerm = query;

  if (match) {
    parsedQty = parseFloat(match[1]) || 1;
    parsedUnit = match[2] ? match[2].toLowerCase() : null;
    foodSearchTerm = match[3].trim();
  }

  // Normalize unit synonyms
  if (parsedUnit === 'gm' || parsedUnit === 'g') parsedUnit = 'g';
  if (parsedUnit === 'rotis') parsedUnit = 'roti';
  if (parsedUnit === 'pieces') parsedUnit = 'piece';
  if (parsedUnit === 'cups') parsedUnit = 'cup';
  if (parsedUnit === 'bowls') parsedUnit = 'bowl';
  if (parsedUnit === 'plates') parsedUnit = 'plate';

  // Search DB using foodSearchTerm or aliases
  let matchedFoods = db.filter(food => {
    const nameMatch = food.name.toLowerCase().includes(foodSearchTerm);
    const categoryMatch = food.category.toLowerCase().includes(foodSearchTerm);
    const aliasMatch = food.aliases && food.aliases.some(a => a.toLowerCase().includes(foodSearchTerm) || foodSearchTerm.includes(a.toLowerCase()));
    return nameMatch || categoryMatch || aliasMatch;
  });

  return {
    parsedQty,
    parsedUnit,
    foodSearchTerm,
    matchedFoods
  };
}

function initQuickSearch() {
  const input = document.getElementById('quick-food-input');
  const dropdown = document.getElementById('search-dropdown');
  if (!input || !dropdown) return;

  const db = window.FOOD_DATABASE || [];

  input.addEventListener('input', (e) => {
    const rawVal = e.target.value;
    if (!rawVal.trim()) {
      dropdown.classList.remove('active');
      return;
    }

    const nlpResult = parseNaturalLanguageFoodInput(rawVal);
    const matches = nlpResult.matchedFoods;

    if (matches.length === 0) {
      dropdown.innerHTML = `<div style="padding: 12px; font-size: 13px; color: var(--text-muted); text-align: center;">No matching food. Try "100 gm egg bhurji", "2 roti", "1 bowl dal"</div>`;
    } else {
      dropdown.innerHTML = matches.map(food => {
        // Suggest closest matching unit from serving options
        let targetUnit = nlpResult.parsedUnit || food.defaultUnit;
        let matchedServing = food.servings.find(s => s.unit === targetUnit) || food.servings[0];

        const grams = matchedServing.grams * nlpResult.parsedQty;
        const ratio = grams / 100;
        const calcCal = Math.round(food.calories * ratio);

        return `
          <div class="search-item-row" data-id="${food.id}" data-qty="${nlpResult.parsedQty}" data-unit="${matchedServing.unit}">
            <div>
              <div style="font-weight: 700; font-size: 13px; color: var(--text-main);">${food.name}</div>
              <div style="font-size: 11px; color: var(--text-muted);">${nlpResult.parsedQty} ${matchedServing.name} • ${calcCal} kcal</div>
            </div>
            <div style="font-weight: 800; color: var(--primary-blue); font-size: 13px;">+ Log (${calcCal} kcal)</div>
          </div>
        `;
      }).join('');
    }

    dropdown.classList.add('active');
  });

  dropdown.addEventListener('click', (e) => {
    const row = e.target.closest('.search-item-row');
    if (!row) return;

    const foodId = row.getAttribute('data-id');
    const qty = parseFloat(row.getAttribute('data-qty')) || 1;
    const unit = row.getAttribute('data-unit');

    const food = db.find(f => f.id === foodId);
    if (food) {
      openAddFoodModal(food, qty, unit);
      dropdown.classList.remove('active');
      input.value = '';
    }
  });

  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.classList.remove('active');
    }
  });
}

function openAddFoodModal(food, prefilledQty = 1, prefilledUnit = null) {
  selectedFoodItem = food;
  document.getElementById('modal-food-title').textContent = `Add ${food.name}`;

  const unitSelect = document.getElementById('modal-serving-unit');
  unitSelect.innerHTML = food.servings.map(s => `<option value="${s.unit}" data-grams="${s.grams}">${s.name}</option>`).join('');

  if (prefilledUnit) {
    unitSelect.value = prefilledUnit;
  }
  document.getElementById('modal-serving-qty').value = prefilledQty;

  updateModalCalcPreview();
  document.getElementById('modal-add-food').classList.add('active');
}

function updateModalCalcPreview() {
  if (!selectedFoodItem) return;

  const unitSelect = document.getElementById('modal-serving-unit');
  const selectedOption = unitSelect.options[unitSelect.selectedIndex];
  const gramsPerUnit = parseFloat(selectedOption.getAttribute('data-grams')) || 100;
  const qty = parseFloat(document.getElementById('modal-serving-qty').value) || 1;

  const totalGrams = gramsPerUnit * qty;
  const ratio = totalGrams / 100;

  document.getElementById('preview-calc-cal').textContent = Math.round(selectedFoodItem.calories * ratio);
  document.getElementById('preview-calc-p').textContent = Math.round(selectedFoodItem.protein * ratio);
  document.getElementById('preview-calc-c').textContent = Math.round(selectedFoodItem.carbs * ratio);
  document.getElementById('preview-calc-f').textContent = Math.round(selectedFoodItem.fat * ratio);
}

// --- CAMERA FOOD SCANNER ---
function initCameraScanner() {
  const modal = document.getElementById('modal-camera-scanner');
  const triggerBtn = document.getElementById('btn-trigger-camera');
  const closeBtn = document.getElementById('btn-close-camera-modal');
  const scanNowBtn = document.getElementById('btn-scan-log-now');
  const presetSelect = document.getElementById('select-scanner-preset');
  const db = window.FOOD_DATABASE || [];
  const presets = window.SCANNER_PRESETS || [];

  if (!triggerBtn) return;

  triggerBtn.addEventListener('click', () => { modal.classList.add('active'); });
  closeBtn.addEventListener('click', () => { modal.classList.remove('active'); });

  scanNowBtn.addEventListener('click', () => {
    const idx = parseInt(presetSelect.value);
    const preset = presets[idx];

    if (preset) {
      preset.estimatedServings.forEach(serv => {
        const food = db.find(f => f.id === serv.foodId);
        if (food) {
          const ratio = (serv.grams * serv.count) / 100;
          const newEntry = {
            id: 'log_' + Date.now() + Math.random().toString(36).substr(2, 4),
            date: getFormattedDate(0),
            meal: "Lunch",
            name: food.name,
            quantity: serv.count,
            unit: serv.unit,
            grams: serv.grams * serv.count,
            calories: Math.round(food.calories * ratio),
            protein: parseFloat((food.protein * ratio).toFixed(1)),
            carbs: parseFloat((food.carbs * ratio).toFixed(1)),
            fat: parseFloat((food.fat * ratio).toFixed(1))
          };
          foodLogs.push(newEntry);
        }
      });

      saveLogs();
      modal.classList.remove('active');
      renderDashboard();
    }
  });
}

// --- HISTORY RENDERER (WITH 5-DAY CAROUSEL MOVED HERE) ---
function renderHistoryScreen() {
  const datePicker = document.getElementById('history-date-picker');
  if (!datePicker.value) {
    datePicker.value = getFormattedDate(0);
  }

  datePicker.onchange = () => {
    renderHistoryDateLog(datePicker.value);
  };

  render5DayCarouselInHistory();
  renderHistoryDateLog(datePicker.value);
  renderHistoryChart();
}

function render5DayCarouselInHistory() {
  const container = document.getElementById('carousel-cards-container');
  if (!container) return;
  container.innerHTML = '';

  for (let i = 6; i >= 0; i--) {
    const dStr = getFormattedDate(-i);
    const dayName = i === 0 ? "Today" : (i === 1 ? "Yesterday" : new Date(Date.now() - i*86400000).toLocaleDateString('en-US', { weekday: 'short' }));
    
    const dayLogs = foodLogs.filter(l => l.date === dStr);
    const dayCal = Math.round(dayLogs.reduce((sum, item) => sum + item.calories, 0));
    const dayP = Math.round(dayLogs.reduce((sum, item) => sum + item.protein, 0));

    const card = document.createElement('div');
    card.className = 'carousel-card';
    card.innerHTML = `
      <div class="card-day">${dayName} (${dStr.substring(5)})</div>
      <div class="card-cal">${dayCal} kcal</div>
      <div class="card-macros-mini">
        <span>P: ${dayP}g</span>
        <span>Goal ${Math.round((dayCal / (userProfile.targetCal || 2000)) * 100)}%</span>
      </div>
    `;
    container.appendChild(card);
  }
}

function renderHistoryDateLog(dateStr) {
  document.getElementById('history-log-date-label').textContent = dateStr;
  const listContainer = document.getElementById('history-food-list');

  const logs = foodLogs.filter(l => l.date === dateStr);
  if (logs.length === 0) {
    listContainer.innerHTML = `<div style="padding: 16px; background-color: var(--bg-card); border-radius: var(--radius-sm); color: var(--text-muted); text-align: center;">No foods logged for this date.</div>`;
    return;
  }

  const totalCal = Math.round(logs.reduce((sum, i) => sum + i.calories, 0));
  const totalP = Math.round(logs.reduce((sum, i) => sum + i.protein, 0));
  const totalC = Math.round(logs.reduce((sum, i) => sum + i.carbs, 0));
  const totalF = Math.round(logs.reduce((sum, i) => sum + i.fat, 0));

  let html = `
    <div style="background: var(--primary-blue-light); border: 1px solid var(--primary-blue-border); padding: 12px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 700; display: flex; justify-content: space-between;">
      <span>Daily Total: <strong style="color: var(--primary-blue);">${totalCal} kcal</strong></span>
      <span>P: ${totalP}g | C: ${totalC}g | F: ${totalF}g</span>
    </div>
  `;

  logs.forEach(item => {
    html += `
      <div class="food-item-card">
        <div>
          <div class="food-info-title">${item.name} (${item.meal})</div>
          <div class="food-info-sub">${item.quantity} ${item.unit} | P:${item.protein}g C:${item.carbs}g F:${item.fat}g</div>
        </div>
        <span class="food-calories-badge">${Math.round(item.calories)} kcal</span>
      </div>
    `;
  });

  listContainer.innerHTML = html;
}

function renderHistoryChart() {
  const ctx = document.getElementById('historyChart').getContext('2d');
  if (historyChartInstance) historyChartInstance.destroy();

  const labels = [];
  const calData = [];

  for (let i = 6; i >= 0; i--) {
    const dStr = getFormattedDate(-i);
    const label = new Date(Date.now() - i * 86400000).toLocaleDateString('en-US', { weekday: 'short' });
    labels.push(label);

    const dLogs = foodLogs.filter(l => l.date === dStr);
    const sumCal = dLogs.reduce((s, item) => s + item.calories, 0);
    calData.push(Math.round(sumCal));
  }

  historyChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Calories',
        data: calData,
        backgroundColor: '#3B82F6',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: '#334155' } },
        x: { grid: { display: false } }
      }
    }
  });
}

// --- PROFILE & SETTINGS RENDERER ---
function renderSettingsScreen() {
  if (!userProfile) return;

  const initials = (userProfile.name || "Alex Reed").split(' ').map(n=>n[0]).join('').toUpperCase().substring(0, 2);
  document.getElementById('settings-avatar').textContent = initials;
  document.getElementById('settings-name-display').textContent = userProfile.name || "Alex Reed";
  document.getElementById('settings-metrics-display').textContent = `${(userProfile.gender || 'male').toUpperCase()}, ${userProfile.age || 25} yrs | ${userProfile.weight || 70} kg | ${userProfile.height || 175} cm`;

  // Populate all profile edit controls
  document.getElementById('edit-name').value = userProfile.name || "Alex Reed";
  document.getElementById('edit-gender').value = userProfile.gender || "male";
  document.getElementById('edit-age').value = userProfile.age || 25;
  document.getElementById('edit-height').value = userProfile.height || 175;
  document.getElementById('edit-weight').value = userProfile.weight || 70;
  document.getElementById('edit-goal-weight').value = userProfile.goalWeight || userProfile.weight || 68;
  document.getElementById('edit-goal').value = userProfile.goal || 'maintain';
  document.getElementById('edit-activity').value = userProfile.activity || 1.375;
}

// --- EVENT LISTENERS ---
function initEventListeners() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const targetScreen = item.getAttribute('data-target');
      showScreen(targetScreen);
    });
  });

  const googleBtn = document.getElementById('btn-google-login');
  if (googleBtn) {
    googleBtn.onclick = (e) => {
      e.preventDefault();
      userProfile = { ...DEFAULT_PROFILE };
      const targets = calculateNutritionTargets(userProfile);
      userProfile = { ...userProfile, ...targets };
      saveProfile();
      showScreen('screen-home');
    };
  }

  const guestBtn = document.getElementById('btn-guest-login');
  if (guestBtn) {
    guestBtn.onclick = (e) => {
      e.preventDefault();
      showScreen('screen-onboarding');
    };
  }

  const onboardingForm = document.getElementById('form-onboarding');
  if (onboardingForm) {
    onboardingForm.onsubmit = (e) => {
      e.preventDefault();
      const name = document.getElementById('setup-name').value || "Guest User";
      const goal = document.getElementById('setup-goal').value;
      const gender = document.getElementById('setup-gender').value;
      const age = parseInt(document.getElementById('setup-age').value) || 25;
      const height = parseFloat(document.getElementById('setup-height').value) || 175;
      const weight = parseFloat(document.getElementById('setup-weight').value) || 70;
      const activity = parseFloat(document.getElementById('setup-activity').value) || 1.375;

      userProfile = {
        name,
        email: "user@fitbite.app",
        avatar: name.split(' ').map(n=>n[0]).join('').toUpperCase().substring(0, 2),
        goal,
        gender,
        age,
        height,
        weight,
        goalWeight: goal === 'lose' ? weight - 5 : (goal === 'gain' ? weight + 5 : weight),
        activity
      };

      const targets = calculateNutritionTargets(userProfile);
      userProfile = { ...userProfile, ...targets };

      saveProfile();
      showScreen('screen-home');
    };
  }

  document.getElementById('modal-serving-unit').onchange = updateModalCalcPreview;
  document.getElementById('modal-serving-qty').oninput = updateModalCalcPreview;

  document.getElementById('btn-close-food-modal').onclick = () => {
    document.getElementById('modal-add-food').classList.remove('active');
  };

  document.getElementById('btn-confirm-add-food').onclick = () => {
    if (!selectedFoodItem) return;

    const meal = document.getElementById('modal-meal-type').value;
    const unitSelect = document.getElementById('modal-serving-unit');
    const selectedOption = unitSelect.options[unitSelect.selectedIndex];
    const gramsPerUnit = parseFloat(selectedOption.getAttribute('data-grams')) || 100;
    const qty = parseFloat(document.getElementById('modal-serving-qty').value) || 1;

    const totalGrams = gramsPerUnit * qty;
    const ratio = totalGrams / 100;

    const newEntry = {
      id: 'log_' + Date.now() + Math.random().toString(36).substr(2, 4),
      date: getFormattedDate(0),
      meal,
      name: selectedFoodItem.name,
      quantity: qty,
      unit: unitSelect.value,
      grams: totalGrams,
      calories: Math.round(selectedFoodItem.calories * ratio),
      protein: parseFloat((selectedFoodItem.protein * ratio).toFixed(1)),
      carbs: parseFloat((selectedFoodItem.carbs * ratio).toFixed(1)),
      fat: parseFloat((selectedFoodItem.fat * ratio).toFixed(1))
    };

    foodLogs.push(newEntry);
    saveLogs();

    document.getElementById('modal-add-food').classList.remove('active');
    renderDashboard();
  };

  // Full Profile Save Handler in Settings
  document.getElementById('btn-save-settings').onclick = () => {
    const name = document.getElementById('edit-name').value || "Alex Reed";
    userProfile.name = name;
    userProfile.avatar = name.split(' ').map(n=>n[0]).join('').toUpperCase().substring(0, 2);
    userProfile.gender = document.getElementById('edit-gender').value;
    userProfile.age = parseInt(document.getElementById('edit-age').value) || userProfile.age;
    userProfile.height = parseFloat(document.getElementById('edit-height').value) || userProfile.height;
    userProfile.weight = parseFloat(document.getElementById('edit-weight').value) || userProfile.weight;
    userProfile.goalWeight = parseFloat(document.getElementById('edit-goal-weight').value) || userProfile.goalWeight;
    userProfile.goal = document.getElementById('edit-goal').value;
    userProfile.activity = parseFloat(document.getElementById('edit-activity').value) || userProfile.activity;

    const targets = calculateNutritionTargets(userProfile);
    userProfile = { ...userProfile, ...targets };

    saveProfile();
    alert("Profile and daily targets updated successfully!");
    renderDashboard();
    renderSettingsScreen();
  };

  document.getElementById('btn-toggle-theme').onclick = () => {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    try { localStorage.setItem(STORAGE_KEYS.THEME, newTheme); } catch(e){}
    updateThemeButtonText(newTheme);
  };

  document.getElementById('btn-export-csv').onclick = exportLogsToCSV;

  document.getElementById('btn-clear-data').onclick = () => {
    if (confirm("Are you sure you want to reset all FitBite data?")) {
      try { localStorage.clear(); } catch(e){}
      userProfile = null;
      foodLogs = [];
      showScreen('screen-login');
    }
  };

  initQuickSearch();
  initCameraScanner();
}

function updateThemeButtonText(theme) {
  document.getElementById('theme-status-text').textContent = theme === 'dark' ? 'Dark' : 'Light';
}

function exportLogsToCSV() {
  if (foodLogs.length === 0) {
    alert("No food logs available to export.");
    return;
  }

  let csv = "Date,Meal,Food Name,Quantity,Unit,Grams,Calories (kcal),Protein (g),Carbs (g),Fat (g)\n";
  foodLogs.forEach(l => {
    csv += `"${l.date}","${l.meal}","${l.name}",${l.quantity},"${l.unit}",${l.grams},${l.calories},${l.protein},${l.carbs},${l.fat}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FitBite_FoodLog_${getFormattedDate(0)}.csv`;
  a.click();
}
