const PRESET_DEPARTMENTS = ["BCA", "BBA", "B.TECH", "MBA", "MCA"];

const DEPARTMENT_MAX_YEARS = {
  BCA: 3,
  BBA: 3,
  MBA: 2,
  MCA: 2,
  BTECH: 4,
};

function getMaxYearForDepartment(department) {
  const normalized = String(department || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  return DEPARTMENT_MAX_YEARS[normalized] || 4;
}

const state = {
  students: [],
  page: 1,
  pages: 1,
  limit: 12,
  search: "",
  department: "All",
  year: "All",
  status: "All",
  sort: "-createdAt",
  editingId: null,
  deletingStudent: null,
  dbConnected: false,
};

const els = {
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  addStudentBtn: document.getElementById("addStudentBtn"),
  emptyAddBtn: document.getElementById("emptyAddBtn"),
  statTotal: document.getElementById("statTotal"),
  statActive: document.getElementById("statActive"),
  statAvgCgp: document.getElementById("statAvgCgp"),
  statDepartments: document.getElementById("statDepartments"),
  searchInput: document.getElementById("searchInput"),
  departmentFilter: document.getElementById("departmentFilter"),
  yearFilter: document.getElementById("yearFilter"),
  statusFilter: document.getElementById("statusFilter"),
  sortSelect: document.getElementById("sortSelect"),
  studentsBody: document.getElementById("studentsBody"),
  emptyState: document.getElementById("emptyState"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptySubtitle: document.getElementById("emptySubtitle"),
  resultsMeta: document.getElementById("resultsMeta"),
  pageMeta: document.getElementById("pageMeta"),
  prevPageBtn: document.getElementById("prevPageBtn"),
  nextPageBtn: document.getElementById("nextPageBtn"),
  studentModal: document.getElementById("studentModal"),
  modalTitle: document.getElementById("modalTitle"),
  studentForm: document.getElementById("studentForm"),
  fieldStudentId: document.getElementById("fieldStudentId"),
  fieldName: document.getElementById("fieldName"),
  fieldEmail: document.getElementById("fieldEmail"),
  fieldPhone: document.getElementById("fieldPhone"),
  fieldDepartment: document.getElementById("fieldDepartment"),
  fieldStatus: document.getElementById("fieldStatus"),
  fieldYearLabel: document.getElementById("fieldYearLabel"),
  fieldYear: document.getElementById("fieldYear"),
  fieldCgp: document.getElementById("fieldCgp"),
  formError: document.getElementById("formError"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelModalBtn: document.getElementById("cancelModalBtn"),
  submitModalBtn: document.getElementById("submitModalBtn"),
  deleteModal: document.getElementById("deleteModal"),
  deleteMessage: document.getElementById("deleteMessage"),
  closeDeleteBtn: document.getElementById("closeDeleteBtn"),
  cancelDeleteBtn: document.getElementById("cancelDeleteBtn"),
  confirmDeleteBtn: document.getElementById("confirmDeleteBtn"),
  toastStack: document.getElementById("toastStack"),
};

function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = `toast${isError ? " error" : ""}`;
  toast.textContent = message;
  els.toastStack.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("student-db-theme", theme);
}

function initTheme() {
  const saved = localStorage.getItem("student-db-theme") || "dark";
  applyTheme(saved);
}

async function checkHealth() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    state.dbConnected = Boolean(data.ok);
  } catch {
    state.dbConnected = false;
  }
}

function renderDepartmentOptions(dbDepartments = []) {
  const current = state.department;
  const merged = Array.from(new Set([...PRESET_DEPARTMENTS, ...dbDepartments]));

  els.departmentFilter.innerHTML =
    '<option value="All">All Departments</option>';
  for (const dept of merged) {
    const opt = document.createElement("option");
    opt.value = dept;
    opt.textContent = dept;
    els.departmentFilter.appendChild(opt);
  }
  els.departmentFilter.value = merged.includes(current) ? current : "All";
  syncDropdown(els.departmentFilter);
}

function syncYearFilterOptions() {
  const maxYear =
    state.department === "All" ? 4 : getMaxYearForDepartment(state.department);
  els.yearFilter.innerHTML = '<option value="All">All Years</option>';
  for (let y = 1; y <= maxYear; y += 1) {
    const opt = document.createElement("option");
    opt.value = String(y);
    opt.textContent = `Year ${y}`;
    els.yearFilter.appendChild(opt);
  }
  if (state.year !== "All" && Number(state.year) > maxYear) {
    state.year = "All";
  }
  els.yearFilter.value = state.year;
  syncDropdown(els.yearFilter);
}

const dropdownRegistry = new WeakMap();
const dropdownEntries = [];

function positionDropdownMenu(trigger, menu) {
  const rect = trigger.getBoundingClientRect();
  menu.style.minWidth = `${rect.width}px`;
  menu.style.left = `${rect.left}px`;
  menu.style.top = `${rect.bottom + 6}px`;

  const menuRect = menu.getBoundingClientRect();
  if (rect.bottom + 6 + menuRect.height > window.innerHeight - 12 && rect.top - 6 - menuRect.height > 12) {
    menu.style.top = `${rect.top - menuRect.height - 6}px`;
  }
  if (rect.left + menuRect.width > window.innerWidth - 12) {
    menu.style.left = `${Math.max(12, window.innerWidth - menuRect.width - 12)}px`;
  }
}

function closeAllDropdowns(exceptWrapper = null) {
  for (const { wrapper, trigger, menu } of dropdownEntries) {
    if (wrapper !== exceptWrapper) {
      wrapper.classList.remove("open");
      menu.classList.remove("open");
      trigger.setAttribute("aria-expanded", "false");
    }
  }
}

function syncDropdown(selectEl) {
  const entry = dropdownRegistry.get(selectEl);
  if (!entry) return;
  const { labelEl, menu } = entry;
  const selectedOpt = selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
  labelEl.textContent = selectedOpt ? selectedOpt.textContent : "";

  menu.innerHTML = "";
  for (const opt of selectEl.options) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = `glass-dropdown-option${opt.value === selectEl.value ? " selected" : ""}`;
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", String(opt.value === selectEl.value));
    item.textContent = opt.textContent;
    item.addEventListener("click", () => {
      if (selectEl.value !== opt.value) {
        selectEl.value = opt.value;
        selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      }
      syncDropdown(selectEl);
      closeAllDropdowns();
    });
    menu.appendChild(item);
  }
}

function enhanceSelect(selectEl) {
  if (!selectEl || dropdownRegistry.has(selectEl)) return;

  const wrapper = document.createElement("div");
  wrapper.className = "glass-dropdown";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "glass-dropdown-trigger glass-control";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");

  const labelEl = document.createElement("span");
  trigger.appendChild(labelEl);
  trigger.insertAdjacentHTML(
    "beforeend",
    '<svg class="glass-dropdown-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>'
  );

  const menu = document.createElement("div");
  menu.className = "glass-dropdown-menu";
  menu.setAttribute("role", "listbox");

  selectEl.classList.add("native-select-hidden");
  selectEl.tabIndex = -1;
  selectEl.parentNode.insertBefore(wrapper, selectEl);
  wrapper.appendChild(selectEl);
  wrapper.appendChild(trigger);
  document.body.appendChild(menu);

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const willOpen = !wrapper.classList.contains("open");
    closeAllDropdowns(wrapper);
    wrapper.classList.toggle("open", willOpen);
    menu.classList.toggle("open", willOpen);
    trigger.setAttribute("aria-expanded", String(willOpen));
    if (willOpen) {
      positionDropdownMenu(trigger, menu);
    }
  });

  selectEl.addEventListener("change", () => syncDropdown(selectEl));
  const entry = { wrapper, trigger, labelEl, menu };
  dropdownRegistry.set(selectEl, entry);
  dropdownEntries.push(entry);
  syncDropdown(selectEl);
}

function syncModalYearLimit() {
  const maxYear = getMaxYearForDepartment(els.fieldDepartment.value);
  els.fieldYear.max = String(maxYear);
  els.fieldYearLabel.textContent = `Year (1-${maxYear})`;

  if (els.fieldYear.value !== "") {
    const current = Number(els.fieldYear.value);
    if (!Number.isNaN(current) && current > maxYear) {
      els.fieldYear.value = String(maxYear);
    }
  }
}

function renderStudents(students) {
  if (!students.length) {
    els.studentsBody.innerHTML = "";
    els.emptyState.classList.remove("hidden");
    if (!state.dbConnected) {
      els.emptyTitle.textContent = "MongoDB is not connected";
      els.emptySubtitle.textContent =
        "Start your MongoDB service (127.0.0.1:27017) or set MONGODB_URI in .env.";
    } else {
      els.emptyTitle.textContent = "No students found";
      els.emptySubtitle.textContent =
        "Add a new student record to get started.";
    }
    return;
  }

  els.emptyState.classList.add("hidden");
  els.studentsBody.innerHTML = students
    .map(
      (s) => `
      <tr data-id="${escapeHtml(s._id)}">
        <td class="mono">${escapeHtml(s.studentId)}</td>
        <td>
          <div class="student-name">${escapeHtml(s.name)}</div>
          <div class="student-email">${escapeHtml(s.email)}</div>
        </td>
        <td>${escapeHtml(s.department)}</td>
        <td class="mono">Year ${escapeHtml(String(s.year))}</td>
        <td class="mono">${Number(s.cgp ?? 0).toFixed(2)}</td>
        <td><span class="badge badge-${escapeHtml(s.status)}">${escapeHtml(s.status)}</span></td>
        <td class="align-right">
          <div class="row-actions">
            <button class="row-action-btn edit" type="button" data-action="edit" data-id="${escapeHtml(s._id)}" title="Edit student">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
                <path d="M12 20h9"></path>
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path>
              </svg>
            </button>
            <button class="row-action-btn delete" type="button" data-action="delete" data-id="${escapeHtml(s._id)}" title="Delete student">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
                <path d="M3 6h18"></path>
                <path d="M8 6V4h8v2"></path>
                <path d="M19 6l-1 14H6L5 6"></path>
              </svg>
            </button>
          </div>
        </td>
      </tr>
    `,
    )
    .join("");
}

async function fetchStudents() {
  await checkHealth();
  if (!state.dbConnected) {
    state.students = [];
    renderDepartmentOptions();
    syncYearFilterOptions();
    renderStudents([]);
    els.resultsMeta.textContent = "0 records";
    els.pageMeta.textContent = "1 / 1";
    els.prevPageBtn.disabled = true;
    els.nextPageBtn.disabled = true;
    return;
  }

  try {
    const params = new URLSearchParams({
      search: state.search,
      department: state.department,
      year: state.year,
      status: state.status,
      sort: state.sort,
      page: String(state.page),
      limit: String(state.limit),
    });

    const data = await apiRequest(`/api/students?${params.toString()}`);
    state.students = data.students;
    state.pages = data.pagination.pages;

    els.statTotal.textContent = String(data.stats.total);
    els.statActive.textContent = String(data.stats.active);
    els.statAvgCgp.textContent = Number(data.stats.avgCgp || 0).toFixed(2);
    els.statDepartments.textContent = String(data.stats.departments.length);

    renderDepartmentOptions(data.stats.departments);
    syncYearFilterOptions();
    renderStudents(data.students);

    const total = data.pagination.total;
    els.resultsMeta.textContent = `${total} ${total === 1 ? "record" : "records"}`;
    els.pageMeta.textContent = `${data.pagination.page} / ${data.pagination.pages}`;
    els.prevPageBtn.disabled = data.pagination.page <= 1;
    els.nextPageBtn.disabled = data.pagination.page >= data.pagination.pages;
  } catch (err) {
    showToast(err.message, true);
  }
}

function openStudentModal(student = null) {
  state.editingId = student ? student._id : null;
  els.modalTitle.textContent = student ? "Edit Student" : "Add Student";
  els.submitModalBtn.textContent = student ? "Update Student" : "Save Student";
  els.formError.classList.add("hidden");

  els.fieldStudentId.value = student ? student.studentId : "";
  els.fieldName.value = student ? student.name : "";
  els.fieldEmail.value = student ? student.email : "";
  els.fieldPhone.value = student ? student.phone || "" : "";
  const deptValue = student ? student.department : "BCA";
  if (
    deptValue &&
    !Array.from(els.fieldDepartment.options).some((opt) => opt.value === deptValue)
  ) {
    const customOpt = document.createElement("option");
    customOpt.value = deptValue;
    customOpt.textContent = deptValue;
    els.fieldDepartment.appendChild(customOpt);
  }
  els.fieldDepartment.value = deptValue;
  syncDropdown(els.fieldDepartment);
  els.fieldStatus.value = student ? student.status : "Active";
  syncDropdown(els.fieldStatus);
  els.fieldYear.value = student ? String(student.year) : "1";
  els.fieldCgp.value = student ? String(student.cgp ?? 0) : "7.50";

  syncModalYearLimit();
  els.studentModal.classList.remove("hidden");
  els.fieldStudentId.focus();
}

function closeStudentModal() {
  closeAllDropdowns();
  els.studentModal.classList.add("hidden");
  state.editingId = null;
}

function openDeleteModal(student) {
  state.deletingStudent = student;
  els.deleteMessage.textContent = `Delete ${student.name} (${student.studentId}) from MongoDB? This cannot be undone.`;
  els.deleteModal.classList.remove("hidden");
}

function closeDeleteModal() {
  closeAllDropdowns();
  els.deleteModal.classList.add("hidden");
  state.deletingStudent = null;
}

async function handleSaveStudent(e) {
  e.preventDefault();
  els.formError.classList.add("hidden");

  const department = els.fieldDepartment.value.trim();
  const maxYear = getMaxYearForDepartment(department);
  const year = Number(els.fieldYear.value);
  const cgp = Number(els.fieldCgp.value);

  if (!Number.isInteger(year) || year < 1 || year > maxYear) {
    els.formError.textContent = `Year for ${department || "this department"} must be between 1 and ${maxYear}.`;
    els.formError.classList.remove("hidden");
    return;
  }

  if (Number.isNaN(cgp) || cgp < 0 || cgp > 10) {
    els.formError.textContent = "CGP must be between 0.00 and 10.00.";
    els.formError.classList.remove("hidden");
    return;
  }

  const payload = {
    studentId: els.fieldStudentId.value.trim(),
    name: els.fieldName.value.trim(),
    email: els.fieldEmail.value.trim(),
    phone: els.fieldPhone.value.trim(),
    department,
    status: els.fieldStatus.value,
    year,
    cgp,
  };

  try {
    if (state.editingId) {
      await apiRequest(`/api/students/${state.editingId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      showToast("Student updated.");
    } else {
      await apiRequest("/api/students", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      showToast("Student added.");
    }
    closeStudentModal();
    await fetchStudents();
  } catch (err) {
    els.formError.textContent = err.message;
    els.formError.classList.remove("hidden");
  }
}

async function handleDeleteConfirm() {
  if (!state.deletingStudent) return;
  try {
    await apiRequest(`/api/students/${state.deletingStudent._id}`, {
      method: "DELETE",
    });
    showToast("Student deleted.");
    closeDeleteModal();
    await fetchStudents();
  } catch (err) {
    showToast(err.message, true);
  }
}

let searchTimer = null;

function bindEvents() {
  els.themeToggleBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  els.addStudentBtn.addEventListener("click", () => openStudentModal());
  els.emptyAddBtn.addEventListener("click", () => openStudentModal());

  els.closeModalBtn.addEventListener("click", closeStudentModal);
  els.cancelModalBtn.addEventListener("click", closeStudentModal);
  els.studentForm.addEventListener("submit", handleSaveStudent);

  els.fieldDepartment.addEventListener("input", syncModalYearLimit);
  els.fieldDepartment.addEventListener("change", syncModalYearLimit);

  els.fieldYear.addEventListener("input", () => {
    if (els.fieldYear.value === "") return;
    const maxYear = getMaxYearForDepartment(els.fieldDepartment.value);
    const val = Number(els.fieldYear.value);
    if (val > maxYear) els.fieldYear.value = String(maxYear);
    else if (val < 1) els.fieldYear.value = "1";
  });

  els.fieldCgp.addEventListener("input", () => {
    if (els.fieldCgp.value === "") return;
    const val = Number(els.fieldCgp.value);
    if (val > 10) els.fieldCgp.value = "10";
    else if (val < 0) els.fieldCgp.value = "0";
  });

  els.closeDeleteBtn.addEventListener("click", closeDeleteModal);
  els.cancelDeleteBtn.addEventListener("click", closeDeleteModal);
  els.confirmDeleteBtn.addEventListener("click", handleDeleteConfirm);

  els.searchInput.addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = e.target.value;
      state.page = 1;
      fetchStudents();
    }, 220);
  });

  els.departmentFilter.addEventListener("change", (e) => {
    state.department = e.target.value;
    syncYearFilterOptions();
    state.page = 1;
    fetchStudents();
  });

  els.yearFilter.addEventListener("change", (e) => {
    state.year = e.target.value;
    state.page = 1;
    fetchStudents();
  });

  els.statusFilter.addEventListener("change", (e) => {
    state.status = e.target.value;
    state.page = 1;
    fetchStudents();
  });

  els.sortSelect.addEventListener("change", (e) => {
    state.sort = e.target.value;
    state.page = 1;
    fetchStudents();
  });

  els.prevPageBtn.addEventListener("click", () => {
    if (state.page > 1) {
      state.page -= 1;
      fetchStudents();
    }
  });

  els.nextPageBtn.addEventListener("click", () => {
    if (state.page < state.pages) {
      state.page += 1;
      fetchStudents();
    }
  });

  els.studentsBody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const student = state.students.find((item) => item._id === btn.dataset.id);
    if (!student) return;

    if (btn.dataset.action === "edit") {
      openStudentModal(student);
    } else if (btn.dataset.action === "delete") {
      openDeleteModal(student);
    }
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".glass-dropdown") && !e.target.closest(".glass-dropdown-menu")) {
      closeAllDropdowns();
    }
  });

  window.addEventListener("resize", () => closeAllDropdowns());
  window.addEventListener(
    "scroll",
    (e) => {
      if (e.target && e.target.classList && e.target.classList.contains("glass-dropdown-menu")) {
        return;
      }
      closeAllDropdowns();
    },
    true
  );

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllDropdowns();
      closeStudentModal();
      closeDeleteModal();
    }
  });
}

[
  els.departmentFilter,
  els.yearFilter,
  els.statusFilter,
  els.sortSelect,
  els.fieldDepartment,
  els.fieldStatus,
].forEach(enhanceSelect);

initTheme();
bindEvents();
fetchStudents();
