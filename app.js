// Day Pocket - 최종 버전: 할 일 관리, 태그/상태 필터, 마감일/우선순위, 진행률, LocalStorage

// 1. 주요 DOM 요소 참조
const todayDateEl = document.getElementById("todayDate");
const todoForm = document.getElementById("todoForm");
const todoInput = document.getElementById("todoInput");
const tagInput = document.getElementById("tagInput");
const priorityInput = document.getElementById("priorityInput");
const dueDateInput = document.getElementById("dueDateInput");
const todoListEl = document.getElementById("todoList");
const filterSummaryEl = document.getElementById("filterSummary");

const totalCountEl = document.getElementById("totalCount");
const completedCountEl = document.getElementById("completedCount");
const progressPercentEl = document.getElementById("progressPercent");
const progressBarEl = document.getElementById("progressBar");
const progressTrackEl = document.getElementById("progressTrack");

const statusFilterGroup = document.getElementById("statusFilterGroup");
const tagFilterGroup = document.getElementById("tagFilterGroup");

// 2. 상태 및 LocalStorage 설정
const STORAGE_KEY = "dayPocketTodos";
let todos = [];
let lastGeneratedId = 0;
let currentStatusFilter = "all"; // all | active | completed
let currentTagFilter = "all";    // all | 과제 | 공부 | 약속 | 생활

// 태그 및 우선순위 스타일 클래스 매핑
const TAG_CLASS_MAP = {
  과제: "",
  공부: "tag-study",
  약속: "tag-promise",
  생활: "tag-life",
};

const PRIORITY_CLASS_MAP = {
  높음: "priority-high",
  보통: "priority-medium",
  낮음: "priority-low",
};

// 고유 ID 생성 (연속 등록 시 중복 방지)
function createTodoId() {
  const now = Date.now();
  lastGeneratedId = now > lastGeneratedId ? now : lastGeneratedId + 1;
  return lastGeneratedId;
}

// 3. LocalStorage 저장 및 불러오기
function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (error) {
    console.error("할 일 목록 저장 실패:", error);
  }
}

function loadTodos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("할 일 목록 불러오기 실패:", error);
    return [];
  }
}

// 4. 상단 오늘 날짜 포맷팅
function renderTodayDate() {
  const now = new Date();
  const formatted = now.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  if (todayDateEl) {
    todayDateEl.textContent = formatted;
  }
}

// 5. 진행률 자동 계산 및 표시
function renderProgress() {
  const totalCount = todos.length;
  const completedCount = todos.filter(function (todo) {
    return todo.completed;
  }).length;
  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  if (totalCountEl) {
    totalCountEl.textContent = totalCount;
  }
  if (completedCountEl) {
    completedCountEl.textContent = completedCount;
  }
  if (progressPercentEl) {
    progressPercentEl.textContent = percent + "%";
  }
  if (progressBarEl) {
    progressBarEl.style.width = percent + "%";
  }
  if (progressTrackEl) {
    progressTrackEl.setAttribute("aria-valuenow", String(percent));
  }
}

// 6. 현재 필터 조건에 맞는 할 일 목록 반환
function getFilteredTodos() {
  return todos.filter(function (todo) {
    const matchesStatus =
      currentStatusFilter === "all" ||
      (currentStatusFilter === "active" && !todo.completed) ||
      (currentStatusFilter === "completed" && todo.completed);

    const matchesTag =
      currentTagFilter === "all" || todo.tag === currentTagFilter;

    return matchesStatus && matchesTag;
  });
}

// 7. 현재 필터 안내 문구 업데이트
function updateFilterSummary(visibleCount) {
  if (!filterSummaryEl) return;

  const statusLabels = {
    all: "전체",
    active: "미완료",
    completed: "완료",
  };

  const parts = [];
  if (currentTagFilter !== "all") {
    parts.push("태그: " + currentTagFilter);
  }
  if (currentStatusFilter !== "all") {
    parts.push("상태: " + statusLabels[currentStatusFilter]);
  }

  const label = parts.length > 0 ? parts.join(" · ") : "전체";
  filterSummaryEl.textContent = "현재 보기: " + label + " (" + visibleCount + "개)";
}

// 8. 할 일 목록 화면 렌더링
function renderTodos() {
  if (!todoListEl) return;

  const filteredTodos = getFilteredTodos();
  updateFilterSummary(filteredTodos.length);
  todoListEl.innerHTML = "";

  if (todos.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "empty-state";
    emptyItem.textContent = "아직 담긴 포켓 메모가 없어요. 오늘 할 일을 추가해 보세요!";
    todoListEl.appendChild(emptyItem);
    return;
  }

  if (filteredTodos.length === 0) {
    const noMatchItem = document.createElement("li");
    noMatchItem.className = "empty-state";
    noMatchItem.textContent = "선택한 필터 조건에 맞는 할 일이 없어요.";
    todoListEl.appendChild(noMatchItem);
    return;
  }

  filteredTodos.forEach(function (todo) {
    const li = document.createElement("li");
    li.className = "todo-card";
    if (todo.completed) {
      li.classList.add("is-completed");
    }

    const label = document.createElement("label");
    label.className = "todo-check-wrap";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = todo.completed;
    checkbox.addEventListener("change", function () {
      toggleTodo(todo.id);
    });

    const textSpan = document.createElement("span");
    textSpan.className = "todo-text";
    textSpan.textContent = todo.text;

    label.appendChild(checkbox);
    label.appendChild(textSpan);

    const metaDiv = document.createElement("div");
    metaDiv.className = "todo-meta";

    // 태그 배지
    const tagBadge = document.createElement("span");
    const extraTagClass = TAG_CLASS_MAP[todo.tag] || "";
    tagBadge.className = extraTagClass ? "badge badge-tag " + extraTagClass : "badge badge-tag";
    tagBadge.textContent = todo.tag;
    metaDiv.appendChild(tagBadge);

    // 우선순위 배지
    const priority = todo.priority || "보통";
    const priorityClass = PRIORITY_CLASS_MAP[priority] || "priority-medium";
    const priorityBadge = document.createElement("span");
    priorityBadge.className = "badge badge-priority " + priorityClass;
    priorityBadge.textContent = priority;
    metaDiv.appendChild(priorityBadge);

    // 마감일 배지 (입력된 경우에만 표시)
    if (todo.dueDate) {
      const dateBadge = document.createElement("span");
      dateBadge.className = "badge badge-date";
      dateBadge.textContent = todo.dueDate;
      metaDiv.appendChild(dateBadge);
    }

    // 삭제 버튼
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "삭제";
    deleteBtn.setAttribute("aria-label", todo.text + " 삭제");
    deleteBtn.addEventListener("click", function () {
      deleteTodo(todo.id);
    });

    metaDiv.appendChild(deleteBtn);

    li.appendChild(label);
    li.appendChild(metaDiv);
    todoListEl.appendChild(li);
  });
}

// 9. 화면 전체 갱신 (진행률 + 목록)
function renderApp() {
  renderProgress();
  renderTodos();
}

// 10. 할 일 추가, 완료 토글, 삭제
function addTodo(text, tag, priority, dueDate) {
  const newTodo = {
    id: createTodoId(),
    text: text,
    tag: tag,
    priority: priority,
    dueDate: dueDate,
    completed: false,
  };

  todos.push(newTodo);
  saveTodos();
  renderApp();
}

function toggleTodo(id) {
  todos = todos.map(function (todo) {
    if (todo.id === id) {
      return {
        id: todo.id,
        text: todo.text,
        tag: todo.tag,
        priority: todo.priority,
        dueDate: todo.dueDate,
        completed: !todo.completed,
      };
    }
    return todo;
  });

  saveTodos();
  renderApp();
}

function deleteTodo(id) {
  todos = todos.filter(function (todo) {
    return todo.id !== id;
  });

  saveTodos();
  renderApp();
}

// 11. 필터 버튼 활성화 UI 및 접근성 상태 갱신
function setActiveButton(groupEl, targetBtn) {
  const buttons = groupEl.querySelectorAll(".filter-btn");
  buttons.forEach(function (btn) {
    btn.classList.remove("is-active");
    btn.setAttribute("aria-pressed", "false");
  });
  targetBtn.classList.add("is-active");
  targetBtn.setAttribute("aria-pressed", "true");
}

// 12. 이벤트 연결 및 초기화
function handleFormSubmit(event) {
  event.preventDefault();

  const text = todoInput.value.trim();
  if (!text) {
    todoInput.focus();
    return;
  }

  const selectedTag = tagInput ? tagInput.value : "과제";
  const selectedPriority = priorityInput ? priorityInput.value : "보통";
  const selectedDueDate = dueDateInput ? dueDateInput.value : "";

  addTodo(text, selectedTag, selectedPriority, selectedDueDate);

  todoInput.value = "";
  if (priorityInput) priorityInput.value = "보통";
  if (dueDateInput) dueDateInput.value = "";
  todoInput.focus();
}

function handleStatusFilterClick(event) {
  const button = event.target.closest(".filter-btn");
  if (!button || !button.dataset.status) return;

  currentStatusFilter = button.dataset.status;
  setActiveButton(statusFilterGroup, button);
  renderTodos();
}

function handleTagFilterClick(event) {
  const button = event.target.closest(".filter-btn");
  if (!button || !button.dataset.tag) return;

  currentTagFilter = button.dataset.tag;
  setActiveButton(tagFilterGroup, button);
  renderTodos();
}

function init() {
  todos = loadTodos();
  renderTodayDate();
  renderApp();

  if (todoForm) {
    todoForm.addEventListener("submit", handleFormSubmit);
  }
  if (statusFilterGroup) {
    statusFilterGroup.addEventListener("click", handleStatusFilterClick);
  }
  if (tagFilterGroup) {
    tagFilterGroup.addEventListener("click", handleTagFilterClick);
  }
}

init();
