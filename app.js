const STORAGE_KEY = "momentum_tasks_v1";

const state = {
  tasks: loadTasks(),
  filters: {
    search: "",
    status: "all",
    priority: "all",
    sortBy: "newest",
  },
};

const dom = {
  taskForm: document.getElementById("taskForm"),
  titleInput: document.getElementById("titleInput"),
  notesInput: document.getElementById("notesInput"),
  dueInput: document.getElementById("dueInput"),
  priorityInput: document.getElementById("priorityInput"),
  clearFormBtn: document.getElementById("clearFormBtn"),
  searchInput: document.getElementById("searchInput"),
  statusFilter: document.getElementById("statusFilter"),
  priorityFilter: document.getElementById("priorityFilter"),
  sortBy: document.getElementById("sortBy"),
  markAllBtn: document.getElementById("markAllBtn"),
  clearDoneBtn: document.getElementById("clearDoneBtn"),
  taskList: document.getElementById("taskList"),
  emptyState: document.getElementById("emptyState"),
  template: document.getElementById("taskItemTemplate"),
  totalStat: document.getElementById("totalStat"),
  activeStat: document.getElementById("activeStat"),
  doneStat: document.getElementById("doneStat"),
  todayStat: document.getElementById("todayStat"),
};

init();

function init() {
  wireEvents();
  render();
}

function wireEvents() {
  dom.taskForm.addEventListener("submit", onCreateTask);
  dom.clearFormBtn.addEventListener("click", () => dom.taskForm.reset());

  dom.searchInput.addEventListener("input", (event) => {
    state.filters.search = event.target.value.trim().toLowerCase();
    render();
  });

  dom.statusFilter.addEventListener("change", (event) => {
    state.filters.status = event.target.value;
    render();
  });

  dom.priorityFilter.addEventListener("change", (event) => {
    state.filters.priority = event.target.value;
    render();
  });

  dom.sortBy.addEventListener("change", (event) => {
    state.filters.sortBy = event.target.value;
    render();
  });

  dom.markAllBtn.addEventListener("click", () => {
    if (!state.tasks.length) {
      return;
    }

    state.tasks = state.tasks.map((task) => ({ ...task, done: true, completedAt: task.completedAt || Date.now() }));
    persistTasks();
    render();
  });

  dom.clearDoneBtn.addEventListener("click", () => {
    state.tasks = state.tasks.filter((task) => !task.done);
    persistTasks();
    render();
  });

  dom.taskList.addEventListener("click", onTaskListClick);
}

function onCreateTask(event) {
  event.preventDefault();

  const title = dom.titleInput.value.trim();
  if (!title) {
    dom.titleInput.focus();
    return;
  }

  const task = {
    id: crypto.randomUUID(),
    title,
    notes: dom.notesInput.value.trim(),
    dueDate: dom.dueInput.value || "",
    priority: dom.priorityInput.value,
    done: false,
    createdAt: Date.now(),
    completedAt: null,
  };

  state.tasks.unshift(task);
  persistTasks();
  dom.taskForm.reset();
  dom.titleInput.focus();
  render();
}

function onTaskListClick(event) {
  const item = event.target.closest(".task-item");
  if (!item) {
    return;
  }

  const taskId = item.dataset.taskId;

  if (event.target.closest(".toggle-btn")) {
    toggleTask(taskId);
    return;
  }

  if (event.target.closest(".delete-btn")) {
    deleteTask(taskId);
    return;
  }

  if (event.target.closest(".edit-btn")) {
    editTask(taskId);
  }
}

function toggleTask(taskId) {
  state.tasks = state.tasks.map((task) => {
    if (task.id !== taskId) {
      return task;
    }

    const nextDone = !task.done;
    return {
      ...task,
      done: nextDone,
      completedAt: nextDone ? Date.now() : null,
    };
  });

  persistTasks();
  render();
}

function deleteTask(taskId) {
  state.tasks = state.tasks.filter((task) => task.id !== taskId);
  persistTasks();
  render();
}

function editTask(taskId) {
  const task = state.tasks.find((entry) => entry.id === taskId);
  if (!task) {
    return;
  }

  const nextTitle = window.prompt("Edit title:", task.title);
  if (nextTitle === null) {
    return;
  }

  const cleanTitle = nextTitle.trim();
  if (!cleanTitle) {
    window.alert("Task title cannot be empty.");
    return;
  }

  const nextNotes = window.prompt("Edit notes:", task.notes);
  if (nextNotes === null) {
    return;
  }

  state.tasks = state.tasks.map((entry) => {
    if (entry.id !== taskId) {
      return entry;
    }

    return {
      ...entry,
      title: cleanTitle,
      notes: nextNotes.trim(),
    };
  });

  persistTasks();
  render();
}

function getVisibleTasks() {
  const searched = state.tasks.filter((task) => {
    const text = `${task.title} ${task.notes}`.toLowerCase();
    return text.includes(state.filters.search);
  });

  const statusFiltered = searched.filter((task) => {
    if (state.filters.status === "active") {
      return !task.done;
    }

    if (state.filters.status === "done") {
      return task.done;
    }

    return true;
  });

  const priorityFiltered = statusFiltered.filter((task) => {
    if (state.filters.priority === "all") {
      return true;
    }

    return task.priority === state.filters.priority;
  });

  return sortTasks(priorityFiltered, state.filters.sortBy);
}

function sortTasks(tasks, sortBy) {
  const sorted = [...tasks];

  if (sortBy === "oldest") {
    sorted.sort((a, b) => a.createdAt - b.createdAt);
    return sorted;
  }

  if (sortBy === "priority") {
    const rank = { high: 0, medium: 1, low: 2 };
    sorted.sort((a, b) => {
      const byPriority = rank[a.priority] - rank[b.priority];
      if (byPriority !== 0) {
        return byPriority;
      }

      return b.createdAt - a.createdAt;
    });
    return sorted;
  }

  if (sortBy === "dueSoon") {
    sorted.sort((a, b) => {
      const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Number.POSITIVE_INFINITY;
      const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Number.POSITIVE_INFINITY;
      if (aDue !== bDue) {
        return aDue - bDue;
      }

      return b.createdAt - a.createdAt;
    });
    return sorted;
  }

  sorted.sort((a, b) => b.createdAt - a.createdAt);
  return sorted;
}

function render() {
  const visibleTasks = getVisibleTasks();
  dom.taskList.innerHTML = "";

  visibleTasks.forEach((task) => {
    dom.taskList.appendChild(createTaskNode(task));
  });

  dom.emptyState.classList.toggle("hidden", visibleTasks.length > 0);
  renderStats();
}

function createTaskNode(task) {
  const fragment = dom.template.content.cloneNode(true);
  const item = fragment.querySelector(".task-item");
  const toggleBtn = fragment.querySelector(".toggle-btn");
  const titleNode = fragment.querySelector(".task-title");
  const notesNode = fragment.querySelector(".task-notes");
  const dueChip = fragment.querySelector(".due-chip");
  const priorityChip = fragment.querySelector(".priority-chip");
  const createdChip = fragment.querySelector(".created-chip");

  item.dataset.taskId = task.id;
  item.classList.toggle("done", task.done);

  toggleBtn.classList.toggle("done", task.done);
  toggleBtn.setAttribute("aria-label", task.done ? "Mark task active" : "Mark task complete");

  titleNode.textContent = task.title;

  notesNode.textContent = task.notes;
  notesNode.classList.toggle("hidden", !task.notes);

  const dueLabel = task.dueDate ? formatDue(task.dueDate) : "No deadline";
  const overdue = !task.done && isOverdue(task.dueDate);
  dueChip.textContent = overdue ? `Overdue: ${dueLabel}` : dueLabel;
  dueChip.classList.toggle("overdue", overdue);

  priorityChip.textContent = `${capitalize(task.priority)} priority`;
  priorityChip.className = `chip priority-chip ${task.priority}`;

  createdChip.textContent = `Created ${formatDate(task.createdAt)}`;

  return fragment;
}

function renderStats() {
  const total = state.tasks.length;
  const done = state.tasks.filter((task) => task.done).length;
  const active = total - done;
  const dueToday = state.tasks.filter((task) => isDueToday(task.dueDate) && !task.done).length;

  dom.totalStat.textContent = String(total);
  dom.activeStat.textContent = String(active);
  dom.doneStat.textContent = String(done);
  dom.todayStat.textContent = String(dueToday);
}

function formatDue(isoDate) {
  if (!isoDate) {
    return "No deadline";
  }

  return new Date(`${isoDate}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function isDueToday(isoDate) {
  if (!isoDate) {
    return false;
  }

  const today = new Date();
  const date = new Date(`${isoDate}T00:00:00`);

  return (
    today.getFullYear() === date.getFullYear() &&
    today.getMonth() === date.getMonth() &&
    today.getDate() === date.getDate()
  );
}

function isOverdue(isoDate) {
  if (!isoDate) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(`${isoDate}T00:00:00`);
  return date < today;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function persistTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((task) => task && typeof task.id === "string" && typeof task.title === "string");
  } catch {
    return [];
  }
}
