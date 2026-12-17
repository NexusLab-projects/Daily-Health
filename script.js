
"use strict";

/* =================================
   DAILY HEALTH 2.0
   Aplicativo pessoal de hábitos
================================= */

const STORAGE_KEY = "daily_health_2_v2";

const DEFAULT_HABITS = [
  { id: 1, icon: "🍳", title: "Fazer café da manhã", description: "Começar o dia com uma refeição." },
  { id: 2, icon: "🍌", title: "Comer frutas", description: "Incluir frutas durante o dia." },
  { id: 3, icon: "🍛", title: "Fazer refeições variadas", description: "Variar os alimentos das refeições." },
  { id: 4, icon: "🥪", title: "Fazer lanche à tarde", description: "Organizar os intervalos das refeições." },
  { id: 5, icon: "🥕", title: "Incluir vegetais", description: "Consumir verduras e legumes." },
  { id: 6, icon: "☕", title: "Observar o consumo de café", description: "Prestar atenção à azia e aos horários." },
  { id: 7, icon: "🌙", title: "Cuidar do sono", description: "Manter uma rotina regular de descanso." }
];

const DEFAULT_MEALS = [
  "Café da manhã",
  "Lanche da manhã",
  "Almoço",
  "Lanche da tarde",
  "Jantar"
];

const $ = selector => document.querySelector(selector);

const clone = value => JSON.parse(JSON.stringify(value));

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDefaultDay() {
  return {
    habits: [],
    meals: [],
    foods: [],
    water: []
  };
}

function normalizeDay(day) {
  return {
    habits: Array.isArray(day?.habits)
      ? day.habits.filter(Number.isInteger)
      : [],
    meals: Array.isArray(day?.meals)
      ? day.meals.filter(Number.isInteger)
      : [],
    foods: Array.isArray(day?.foods)
      ? day.foods.filter(item =>
          item &&
          typeof item.name === "string" &&
          typeof item.meal === "string"
        ).slice(0, 500)
      : [],
    water: Array.isArray(day?.water)
      ? day.water.filter(item =>
          item &&
          Number.isFinite(item.amount) &&
          item.amount > 0 &&
          item.amount <= 5000
        ).slice(0, 500)
      : []
  };
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return {
        habits: clone(DEFAULT_HABITS),
        days: {}
      };
    }

    const saved = JSON.parse(raw);

    if (!saved || typeof saved !== "object" ||
        !saved.days || typeof saved.days !== "object") {
      throw new Error("Dados inválidos");
    }

    const habits = Array.isArray(saved.habits)
      ? saved.habits
          .filter(h => h && Number.isInteger(h.id) &&
            typeof h.title === "string")
          .slice(0, 30)
      : clone(DEFAULT_HABITS);

    const days = {};

    for (const [date, day] of Object.entries(saved.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        days[date] = normalizeDay(day);
      }
    }

    return { habits, days };

  } catch (error) {
    console.error("Falha ao carregar dados:", error);

    return {
      habits: clone(DEFAULT_HABITS),
      days: {}
    };
  }
}

let data = loadData();

let selectedDate = localDate();

let calendarMonth = new Date();
calendarMonth.setDate(1);

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error("Erro ao salvar:", error);
    toast("Não foi possível salvar os dados.");
    return false;
  }
}

function getDay(date = localDate()) {
  if (!data.days[date]) {
    data.days[date] = getDefaultDay();
  }

  return data.days[date];
}

function hasRecords(day) {
  return day.habits.length > 0 ||
    day.meals.length > 0 ||
    day.foods.length > 0 ||
    day.water.length > 0;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function toast(message) {
  const element = $("#toast");

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 2400);
}

function formatDate(date) {
  return new Date(date + "T12:00:00").toLocaleDateString(
    "pt-BR",
    {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric"
    }
  );
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString(
    "pt-BR",
    { hour: "2-digit", minute: "2-digit" }
  );
}

/* =================================
   NAVEGAÇÃO
================================= */

function navigate(page) {
  const validPages = [
    "dashboard",
    "food",
    "water",
    "calendar",
    "stats",
    "settings"
  ];

  if (!validPages.includes(page)) return;

  document.querySelectorAll(".page").forEach(element => {
    element.classList.toggle(
      "active",
      element.id === `page-${page}`
    );
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  if (page === "dashboard") renderDashboard();
  if (page === "food") renderFood();
  if (page === "water") renderWater();
  if (page === "calendar") renderCalendar();
  if (page === "stats") renderStats();
  if (page === "settings") renderSettings();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", event => {
    event.preventDefault();
    navigate(button.dataset.page);
  });
});

$("#quickSettings").addEventListener("click", () => {
  navigate("settings");
});

/* =================================
   DASHBOARD E CHECKLIST
================================= */

function renderDashboard() {
  const day = getDay();
  const total = data.habits.length;
  const completed = day.habits.filter(id =>
    data.habits.some(h => h.id === id)
  ).length;

  const percentage = total
    ? Math.round(completed / total * 100)
    : 0;

  $("#todayLabel").textContent = formatDate(localDate());

  $("#dashboardPercent").textContent = `${percentage}%`;
  $("#ringPercent").textContent = `${percentage}%`;
  $("#dashboardCount").textContent =
    `${completed} de ${total} hábitos`;

  $("#dashboardBar").style.width = `${percentage}%`;

  $("#progressRing").style.background =
    `conic-gradient(var(--red-light) ${percentage * 3.6}deg, #ffffff16 0deg)`;

  let message = "Cada pequeno hábito conta.";

  if (percentage === 100) message = "Todos os hábitos registrados!";
  else if (percentage >= 70) message = "Você está avançando bem.";
  else if (percentage >= 30) message = "Continue no seu ritmo.";
  else if (percentage > 0) message = "Um bom começo!";

  $("#dashboardMessage").textContent = message;

  $("#statHabits").textContent = `${completed}/${total}`;
  $("#statMeals").textContent = `${day.meals.length}/${DEFAULT_MEALS.length}`;

  $("#statWater").textContent =
    `${day.water.reduce((sum, item) => sum + item.amount, 0)} ml`;

  const recordedDays = Object.values(data.days)
    .filter(hasRecords).length;

  $("#statDays").textContent = recordedDays;

  $("#dashboardHabits").innerHTML = data.habits.map(habit => {
    const done = day.habits.includes(habit.id);

    return `
      <div class="habit-item ${done ? "done" : ""}"
           data-habit="${habit.id}"
           role="checkbox"
           aria-checked="${done}"
           tabindex="0">
        <div class="check-box">${done ? "✓" : ""}</div>
        <div class="item-icon">${escapeHTML(habit.icon)}</div>
        <div class="item-info">
          <strong>${escapeHTML(habit.title)}</strong>
          <small>${escapeHTML(habit.description)}</small>
        </div>
      </div>
    `;
  }).join("");

  $("#dashboardHabits").querySelectorAll("[data-habit]")
    .forEach(element => {
      const activate = () => {
        const id = Number(element.dataset.habit);
        const current = getDay().habits;

        data.days[localDate()].habits =
          current.includes(id)
            ? current.filter(item => item !== id)
            : [...current, id];

        saveData();
        renderDashboard();
      };

      element.addEventListener("click", activate);

      element.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activate();
        }
      });
    });
}

/* =================================
   ALIMENTAÇÃO
================================= */

function renderFood() {
  const day = getDay();

  $("#mealList").innerHTML = DEFAULT_MEALS.map((meal, index) => {
    const done = day.meals.includes(index);

    return `
      <div class="meal-item ${done ? "done" : ""}"
           data-meal="${index}">
        <div>
          <span class="meal-name">${meal}</span>
          <small class="meal-time">
            ${done ? "Registrada hoje" : "Ainda não registrada"}
          </small>
        </div>
        <span class="meal-status">${done ? "✓ Concluída" : "○ Registrar"}</span>
      </div>
    `;
  }).join("");

  $("#mealList").querySelectorAll("[data-meal]")
    .forEach(element => {
      element.addEventListener("click", () => {
        const id = Number(element.dataset.meal);
        const meals = getDay().meals;

        data.days[localDate()].meals =
          meals.includes(id)
            ? meals.filter(item => item !== id)
            : [...meals, id];

        saveData();
        renderFood();
        renderDashboard();
      });
    });

  renderFoodEntries();
}

function renderFoodEntries() {
  const entries = getDay().foods;

  if (!entries.length) {
    $("#foodEntries").innerHTML =
      '<p class="muted-note">Nenhum alimento registrado hoje.</p>';
    return;
  }

  $("#foodEntries").innerHTML = entries.map(item => `
    <div class="entry-item">
      <div>
        <strong>${escapeHTML(item.name)}</strong>
        <small class="meal-time">
          ${escapeHTML(item.meal)} · ${formatTime(item.time)}
        </small>
      </div>
      <button type="button" data-delete-food="${item.id}"
              aria-label="Excluir alimento">×</button>
    </div>
  `).join("");

  $("#foodEntries").querySelectorAll("[data-delete-food]")
    .forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.deleteFood;

        const day = getDay();

        day.foods = day.foods.filter(item => item.id !== id);

        saveData();
        renderFoodEntries();
        renderDashboard();
        toast("Registro removido.");
      });
    });
}

$("#foodForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("#foodName").value.trim();
  const meal = $("#foodMeal").value;

  if (!name) return;

  const day = getDay();

  day.foods.push({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()) + Math.random(),
    name,
    meal,
    time: Date.now()
  });

  saveData();

  $("#foodName").value = "";

  renderFoodEntries();
  renderDashboard();

  toast("Alimento registrado!");
});

/* =================================
   HIDRATAÇÃO
================================= */

function getWaterTotal(day = getDay()) {
  return day.water.reduce(
    (total, item) => total + item.amount,
    0
  );
}

function addWater(amount) {
  if (!Number.isFinite(amount) ||
      amount <= 0 ||
      amount > 5000) {
    toast("Quantidade inválida.");
    return;
  }

  getDay().water.push({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()) + Math.random(),
    amount,
    time: Date.now()
  });

  saveData();
  renderWater();
  renderDashboard();

  toast(`${amount} ml registrados.`);
}

document.querySelectorAll("[data-water]").forEach(button => {
  button.addEventListener("click", () => {
    addWater(Number(button.dataset.water));
  });
});

$("#customWaterForm").addEventListener("submit", event => {
  event.preventDefault();

  const input = $("#customWater");
  const amount = Number(input.value);

  if (!Number.isInteger(amount) ||
      amount < 1 ||
      amount > 5000) {
    toast("Informe um valor entre 1 e 5000 ml.");
    return;
  }

  addWater(amount);
  input.value = "";
});

function renderWater() {
  const day = getDay();
  const total = getWaterTotal(day);

  $("#waterTotal").innerHTML =
    `${total.toLocaleString("pt-BR")} <small>ml</small>`;

  // Escala visual ilustrativa, sem representar uma meta diária.
  const visualHeight = Math.min(total / 30, 100);

  $("#waterWave").style.height = `${visualHeight}%`;

  if (!day.water.length) {
    $("#waterEntries").innerHTML =
      '<p class="muted-note">Nenhum consumo registrado hoje.</p>';
    return;
  }

  $("#waterEntries").innerHTML = day.water.map(item => `
    <div class="entry-item">
      <div>
        <strong>${item.amount} ml</strong>
        <small class="meal-time">${formatTime(item.time)}</small>
      </div>
      <button type="button" data-delete-water="${item.id}"
              aria-label="Excluir registro">×</button>
    </div>
  `).join("");

  $("#waterEntries").querySelectorAll("[data-delete-water]")
    .forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.deleteWater;

        day.water = day.water.filter(item => item.id !== id);

        saveData();
        renderWater();
        renderDashboard();
        toast("Registro removido.");
      });
    });
}

$("#clearWater").addEventListener("click", () => {
  if (!confirm("Apagar todos os registros de água de hoje?")) return;

  getDay().water = [];

  saveData();
  renderWater();
  renderDashboard();

  toast("Registros removidos.");
});

/* =================================
   CALENDÁRIO
================================= */

function renderCalendar() {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();

  $("#calendarTitle").textContent =
    calendarMonth.toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric"
    });

  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  const weekdays = ["D", "S", "T", "Q", "Q", "S", "S"];

  let html = weekdays.map(day =>
    `<span class="calendar-day weekday">${day}</span>`
  ).join("");

  for (let i = 0; i < firstDay; i++) {
    html += '<span class="calendar-day"></span>';
  }

  for (let day = 1; day <= totalDays; day++) {
    const date = localDate(new Date(year, month, day));
    const recorded = data.days[date] && hasRecords(data.days[date]);
    const selected = selectedDate === date;
    const future = date > localDate();

    html += `
      <button
        class="calendar-day ${recorded ? "has-data" : ""} ${selected ? "selected" : ""}"
        data-date="${date}"
        ${future ? "disabled" : ""}
        aria-label="${day}"
      >${day}</button>
    `;
  }

  $("#calendarGrid").innerHTML = html;

  $("#calendarGrid").querySelectorAll("[data-date]")
    .forEach(button => {
      button.addEventListener("click", () => {
        selectedDate = button.dataset.date;
        renderCalendar();
        renderSelectedDay();
      });
    });

  renderSelectedDay();
}

function renderSelectedDay() {
  const day = data.days[selectedDate];

  $("#selectedDateTitle").textContent = formatDate(selectedDate);

  if (!day || !hasRecords(day)) {
    $("#selectedDayDetails").innerHTML =
      '<p class="muted-note">Nenhum registro encontrado nesta data.</p>';
    return;
  }

  const totalWater = getWaterTotal(day);

  $("#selectedDayDetails").innerHTML = `
    <div class="entry-item">
      <strong>Hábitos</strong>
      <span>${day.habits.length}/${data.habits.length}</span>
    </div>
    <div class="entry-item">
      <strong>Refeições</strong>
      <span>${day.meals.length}/${DEFAULT_MEALS.length}</span>
    </div>
    <div class="entry-item">
      <strong>Alimentos registrados</strong>
      <span>${day.foods.length}</span>
    </div>
    <div class="entry-item">
      <strong>Água registrada</strong>
      <span>${totalWater.toLocaleString("pt-BR")} ml</span>
    </div>
  `;
}

$("#prevMonth").addEventListener("click", () => {
  calendarMonth.setMonth(calendarMonth.getMonth() - 1);
  renderCalendar();
});

$("#nextMonth").addEventListener("click", () => {
  const next = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth() + 1,
    1
  );

  const current = new Date();
  current.setDate(1);

  if (next > current) return;

  calendarMonth = next;
  renderCalendar();
});

/* =================================
   ESTATÍSTICAS
================================= */

function getLastSevenDays() {
  const result = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    const key = localDate(date);
    const day = data.days[key] || getDefaultDay();

    const percentage = data.habits.length
      ? Math.round(
          day.habits.filter(id =>
            data.habits.some(h => h.id === id)
          ).length / data.habits.length * 100
        )
      : 0;

    result.push({
      date: key,
      day,
      percentage,
      label: date.toLocaleDateString("pt-BR", {
        weekday: "short"
      }).replace(".", "")
    });
  }

  return result;
}

function renderStats() {
  const week = getLastSevenDays();

  $("#weeklyChart").innerHTML = week.map(item => `
    <div class="chart-column">
      <strong>${item.percentage}%</strong>
      <div class="chart-bar"
           style="height:${Math.max(item.percentage, 2)}%">
      </div>
      <small>${item.label}</small>
    </div>
  `).join("");

  const recorded = week.filter(item =>
    hasRecords(item.day)
  );

  const average = recorded.length
    ? Math.round(
        recorded.reduce((sum, item) =>
          sum + item.percentage, 0
        ) / recorded.length
      )
    : 0;

  $("#averageStat").textContent = `${average}%`;
  $("#totalDaysStat").textContent = recorded.length;

  $("#habitStats").innerHTML = data.habits.map(habit => {
    const count = Object.values(data.days).filter(day =>
      day.habits.includes(habit.id)
    ).length;

    return `
      <div class="entry-item">
        <div>
          <strong>${escapeHTML(habit.title)}</strong>
          <small class="meal-time">Registros acumulados</small>
        </div>
        <strong>${count}</strong>
      </div>
    `;
  }).join("");
}

/* =================================
   CONFIGURAÇÕES
================================= */

function renderSettings() {
  $("#settingsHabits").innerHTML = data.habits.map(habit => `
    <div class="settings-habit">
      <input
        type="text"
        maxlength="60"
        value="${escapeHTML(habit.title)}"
        data-edit-habit="${habit.id}"
        aria-label="Nome do hábito"
      >
      <button type="button"
              data-save-habit="${habit.id}">
        ✓
      </button>
    </div>
  `).join("");

  $("#settingsHabits").querySelectorAll("[data-save-habit]")
    .forEach(button => {
      button.addEventListener("click", () => {
        const id = Number(button.dataset.saveHabit);
        const input = $(`[data-edit-habit="${id}"]`);
        const habit = data.habits.find(item => item.id === id);

        const value = input.value.trim();

        if (!value) {
          toast("Digite um nome para o hábito.");
          return;
        }

        habit.title = value;

        saveData();
        renderSettings();
        renderDashboard();
        toast("Hábito atualizado!");
      });
    });
}

$("#exportData").addEventListener("click", () => {
  const backup = {
    app: "Daily Health 2.0",
    version: 2,
    exportedAt: new Date().toISOString(),
    ...data
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `daily-health-${localDate()}.json`;
  link.click();

  URL.revokeObjectURL(url);

  toast("Backup preparado!");
});

$("#importData").addEventListener("change", async event => {
  const file = event.target.files[0];

  if (!file) return;

  try {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error("Arquivo muito grande.");
    }

    const imported = JSON.parse(await file.text());

    if (!imported || !Array.isArray(imported.habits) ||
        !imported.days || typeof imported.days !== "object" ||
        Array.isArray(imported.days)) {
      throw new Error("Formato de backup inválido.");
    }

    if (!confirm("Substituir os dados atuais pelo backup?")) {
      event.target.value = "";
      return;
    }

    const habits = imported.habits
      .filter(h => h && Number.isInteger(h.id) &&
        typeof h.title === "string" &&
        h.title.length <= 60)
      .slice(0, 30);

    const days = {};

    for (const [date, day] of Object.entries(imported.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        days[date] = normalizeDay(day);
      }
    }

    data = { habits, days };

    saveData();
    renderDashboard();
    renderSettings();

    toast("Backup importado!");

  } catch (error) {
    toast(error.message || "Não foi possível importar.");
  }

  event.target.value = "";
});

$("#resetAll").addEventListener("click", () => {
  if (!confirm("Isso apagará todo o histórico e os hábitos. Continuar?")) {
    return;
  }

  if (!confirm("Confirma definitivamente a exclusão dos dados?")) {
    return;
  }

  data = {
    habits: clone(DEFAULT_HABITS),
    days: {}
  };

  saveData();

  selectedDate = localDate();
  calendarMonth = new Date();
  calendarMonth.setDate(1);

  renderDashboard();
  renderSettings();

  toast("Dados reiniciados.");
});

/* =================================
   INICIALIZAÇÃO
================================= */

function init() {
  renderDashboard();
  renderFood();
  renderWater();
  renderCalendar();
  renderStats();
  renderSettings();
  navigate("dashboard");
}

init();
