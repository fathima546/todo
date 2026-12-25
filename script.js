const STORAGE_KEY = "lavender_todo_tasks_v1";

// State
let tasks = [];
let currentFilter = "all";
let editingTaskId = null;

// DOM Elements
const welcomeGreeting = document.getElementById("welcome-greeting");
const currentDateLabel = document.getElementById("current-date-label");
const clearAllBtn = document.getElementById("clear-all-btn");

const totalCountEl = document.getElementById("total-count");
const completedCountEl = document.getElementById("completed-count");
const pendingCountEl = document.getElementById("pending-count");
const progressPercentEl = document.getElementById("progress-percent");
const progressFillEl = document.getElementById("progress-fill");
const progressBarTrack = document.getElementById("progress-bar-track");

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskCategory = document.getElementById("task-category");
const taskDueDate = document.getElementById("task-due-date");

const filterBtns = document.querySelectorAll(".filter-btn");
const filterSummary = document.getElementById("filter-summary");
const taskListEl = document.getElementById("task-list");
const emptyStateEl = document.getElementById("empty-state");
const emptyTitleEl = document.getElementById("empty-title");
const emptySubtitleEl = document.getElementById("empty-subtitle");

// Modal Elements
const editModal = document.getElementById("edit-modal");
const editForm = document.getElementById("edit-form");
const editTaskInput = document.getElementById("edit-task-input");
const editTaskCategory = document.getElementById("edit-task-category");
const editTaskDueDate = document.getElementById("edit-task-due-date");
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");

// Initialize
function init() {
  setGreetingAndDate();
  loadTasks();
  render();
  bindEvents();
}

function setGreetingAndDate() {
  const now = new Date();
  const hour = now.getHours();
  let greeting = "Good evening!";
  if (hour < 12) greeting = "Good morning!";
  else if (hour < 18) greeting = "Good afternoon!";

  welcomeGreeting.textContent = `${greeting} Ready to be productive?`;
  currentDateLabel.textContent = now.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    tasks = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(tasks)) tasks = [];
  } catch {
    tasks = [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function bindEvents() {
  taskForm.addEventListener("submit", handleAddTask);
  clearAllBtn.addEventListener("click", handleClearAll);

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-selected", String(isActive));
      });
      render();
    });
  });

  editForm.addEventListener("submit", handleSaveEdit);
  closeModalBtn.addEventListener("click", closeEditModal);
  cancelEditBtn.addEventListener("click", closeEditModal);
  editModal.addEventListener("click", (e) => {
    if (e.target === editModal) closeEditModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !editModal.classList.contains("hidden")) {
      closeEditModal();
    }
  });
}

function handleAddTask(e) {
  e.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;

  const newTask = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title,
    category: taskCategory.value,
    dueDate: taskDueDate.value || "",
    completed: false,
    createdAt: Date.now(),
  };

  tasks.unshift(newTask);
  saveTasks();
  taskInput.value = "";
  taskDueDate.value = "";
  taskInput.focus();
  render();
}

function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

function openEditModal(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  editingTaskId = id;
  editTaskInput.value = task.title;
  editTaskCategory.value = task.category;
  editTaskDueDate.value = task.dueDate || "";
  editModal.classList.remove("hidden");
  editTaskInput.focus();
}

function closeEditModal() {
  editingTaskId = null;
  editModal.classList.add("hidden");
}

function handleSaveEdit(e) {
  e.preventDefault();
  if (!editingTaskId) return;
  const title = editTaskInput.value.trim();
  if (!title) return;

  const task = tasks.find((t) => t.id === editingTaskId);
  if (task) {
    task.title = title;
    task.category = editTaskCategory.value;
    task.dueDate = editTaskDueDate.value || "";
    saveTasks();
  }
  closeEditModal();
  render();
}

function handleClearAll() {
  if (tasks.length === 0) return;
  if (confirm("Are you sure you want to delete all tasks? This cannot be undone.")) {
    tasks = [];
    saveTasks();
    render();
  }
}

function getFilteredTasks() {
  if (currentFilter === "pending") return tasks.filter((t) => !t.completed);
  if (currentFilter === "completed") return tasks.filter((t) => t.completed);
  return tasks;
}

function isOverdue(dueDate, completed) {
  if (!dueDate || completed) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dueDate.split("-").map(Number);
  const due = new Date(y, m - 1, d);
  return due < today;
}

function formatDueDate(dueDate) {
  if (!dueDate) return "";
  const [y, m, d] = dueDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  totalCountEl.textContent = total;
  completedCountEl.textContent = completed;
  pendingCountEl.textContent = pending;

  progressPercentEl.textContent = `${percent}%`;
  progressFillEl.style.width = `${percent}%`;
  progressBarTrack.setAttribute("aria-valuenow", String(percent));

  clearAllBtn.disabled = total === 0;
}

function render() {
  updateStats();
  const filtered = getFilteredTasks();

  filterSummary.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? "task" : "tasks"}`;
  taskListEl.innerHTML = "";

  if (filtered.length === 0) {
    emptyStateEl.classList.remove("hidden");
    if (tasks.length === 0) {
      emptyTitleEl.textContent = "No tasks yet";
      emptySubtitleEl.textContent = "Add your first task above to get started!";
    } else if (currentFilter === "pending") {
      emptyTitleEl.textContent = "All caught up!";
      emptySubtitleEl.textContent = "You have no pending tasks.";
    } else {
      emptyTitleEl.textContent = "No completed tasks yet";
      emptySubtitleEl.textContent = "Complete a task to see it here.";
    }
    return;
  }

  emptyStateEl.classList.add("hidden");

  filtered.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-card${task.completed ? " completed" : ""}`;

    const overdue = isOverdue(task.dueDate, task.completed);
    const dueDateHtml = task.dueDate
      ? `<span class="due-date-badge${overdue ? " overdue" : ""}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          ${overdue ? "Overdue: " : ""}${formatDueDate(task.dueDate)}
        </span>`
      : "";

    li.innerHTML = `
      <div class="task-left">
        <input
          type="checkbox"
          class="task-checkbox"
          ${task.completed ? "checked" : ""}
          aria-label="Mark task as ${task.completed ? "pending" : "completed"}"
        />
        <div class="task-content">
          <span class="task-title"></span>
          <div class="task-meta">
            <span class="category-badge category-${task.category}">${task.category}</span>
            ${dueDateHtml}
          </div>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn edit-btn" type="button" title="Edit task" aria-label="Edit task">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="icon-btn delete-btn" type="button" title="Delete task" aria-label="Delete task">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    `;

    li.querySelector(".task-title").textContent = task.title;
    li.querySelector(".task-checkbox").addEventListener("change", () => toggleTask(task.id));
    li.querySelector(".edit-btn").addEventListener("click", () => openEditModal(task.id));
    li.querySelector(".delete-btn").addEventListener("click", () => deleteTask(task.id));

    taskListEl.appendChild(li);
  });
}

init();
