/* ==========================================================================
   STUDYFLOW - CORE APPLICATION JAVASCRIPT (WITH DYNAMIC SUBJECT CREATION)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // ==================== STATE MANAGEMENT ====================
    let users = JSON.parse(localStorage.getItem('studyflow_users')) || [];
    let currentUser = null;
    let todos = [];
    let categories = [];
    let alertSettings = {
        enabled: true,
        dayBefore: true,
        hourBefore: true
    };
    
    // Active Filters State
    let activeFilters = {
        period: 'all',
        category: 'all',
        status: 'all'
    };
    let activeSort = 'dueSoon'; // dueSoon, priorityHigh, newest

    // Intermediary rating states
    let currentRatingValue = 0;
    let editRatingValue = 0;

    // Neon Color Palette for Newly Registered Categories
    const colorPalette = [
        "#ff9f43", // Orange
        "#1dd1a1", // Green
        "#ff6b6b", // Coral
        "#54a0ff", // Blue
        "#a29bfe", // Purple
        "#fd79a8", // Pink
        "#00bec4", // Teal
        "#ffeaa7", // Yellow
        "#ff7675", // Red-orange
        "#74b9ff"  // Sky blue
    ];

    // ==================== DOM ELEMENTS ====================
    // Auth Sections & Cards
    const authSection = document.getElementById('auth-section');
    const mainSection = document.getElementById('main-section');
    const loginCard = document.getElementById('login-card');
    const signupCard = document.getElementById('signup-card');
    
    // Auth Forms & Inputs
    const loginForm = document.getElementById('login-form');
    const loginEmail = document.getElementById('login-email');
    const loginPassword = document.getElementById('login-password');
    const autoLoginCheck = document.getElementById('auto-login');
    
    const signupForm = document.getElementById('signup-form');
    const signupEmail = document.getElementById('signup-email');
    const signupPassword = document.getElementById('signup-password');
    const signupPasswordConfirm = document.getElementById('signup-password-confirm');
    
    const goToSignup = document.getElementById('go-to-signup');
    const goToLogin = document.getElementById('go-to-login');
    
    // Header & User profile info
    const logoutBtn = document.getElementById('logout-btn');
    const studentEmailDisplay = document.getElementById('student-email-display');
    
    // Dashboard Stats DOM Elements
    const overallProgressPercent = document.getElementById('overall-progress-percent');
    const overallProgressBar = document.getElementById('overall-progress-bar');
    const subjectStatsList = document.getElementById('subject-stats-list');
    
    // Todo Creation Form Elements
    const todoForm = document.getElementById('todo-form');
    const todoTitle = document.getElementById('todo-title');
    const todoDate = document.getElementById('todo-date');
    const todoTime = document.getElementById('todo-time');
    const starRatingInput = document.getElementById('star-rating-input');
    const todoPriority = document.getElementById('todo-priority');
    const todoCategory = document.getElementById('todo-category');
    
    // Subject/Category Creation Form Elements
    const subjectForm = document.getElementById('subject-form');
    const newSubjectTitle = document.getElementById('new-subject-title');
    
    // Alert Setting Elements
    const alertMasterToggle = document.getElementById('alert-master-toggle');
    const alertOptionsBox = document.getElementById('alert-options-box');
    const alertDayBefore = document.getElementById('alert-day-before');
    const alertHourBefore = document.getElementById('alert-hour-before');
    
    // Filter & Sort Elements
    const periodFilters = document.getElementById('filter-period');
    const categoryFilters = document.getElementById('filter-category');
    const statusFilters = document.getElementById('filter-status');
    const todoSort = document.getElementById('todo-sort');
    
    // List Area
    const todoList = document.getElementById('todo-list');
    const todoCountSpan = document.getElementById('todo-count');
    
    // Modals
    const editModal = document.getElementById('edit-modal');
    const editTodoForm = document.getElementById('edit-todo-form');
    const editTodoId = document.getElementById('edit-todo-id');
    const editTodoTitle = document.getElementById('edit-todo-title');
    const editTodoDate = document.getElementById('edit-todo-date');
    const editTodoTime = document.getElementById('edit-todo-time');
    const editStarRatingInput = document.getElementById('edit-star-rating-input');
    const editTodoPriority = document.getElementById('edit-todo-priority');
    const closeEditModalBtn = document.getElementById('close-edit-modal-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    
    const deleteModal = document.getElementById('delete-modal');
    const deleteTodoId = document.getElementById('delete-todo-id');
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
    
    const toastContainer = document.getElementById('toast-container');

    // ==================== INITIALIZATION & AUTO-LOGIN ====================
    function initApp() {
        const savedSession = localStorage.getItem('studyflow_current_user') || sessionStorage.getItem('studyflow_current_user');
        
        if (savedSession) {
            currentUser = JSON.parse(savedSession);
            loadUserData();
            showMainSection();
        } else {
            showAuthSection();
        }
        
        // Setup Date Input Default (Today)
        const today = new Date().toISOString().split('T')[0];
        todoDate.value = today;
        todoTime.value = "23:59";
    }

    // ==================== TOAST NOTIFICATION UTILITY ====================
    function showToast(title, message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let icon = 'fa-info-circle';
        if (type === 'success') icon = 'fa-circle-check';
        if (type === 'alert') icon = 'fa-triangle-exclamation';
        
        toast.innerHTML = `
            <div class="toast-icon"><i class="fa-solid ${icon}"></i></div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
        `;
        
        toastContainer.appendChild(toast);
        
        if (type === 'alert') {
            playSystemSound();
        }
        
        // Close event
        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.remove();
        });
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.animation = 'fadeIn 0.3s reverse forwards';
                setTimeout(() => toast.remove(), 300);
            }
        }, 5000);
    }
    
    function playSystemSound() {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
            oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.15); // E5
            
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
            
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.45);
        } catch (e) {
            console.log('Audio Context blocked: ', e);
        }
    }

    // ==================== NAVIGATION / SPA CONTROL ====================
    function showAuthSection() {
        authSection.classList.remove('hidden');
        mainSection.classList.add('hidden');
        loginEmail.value = '';
        loginPassword.value = '';
        autoLoginCheck.checked = false;
    }
    
    function showMainSection() {
        authSection.classList.add('hidden');
        mainSection.classList.remove('hidden');
        studentEmailDisplay.textContent = currentUser.email;
        renderCategoriesUI();
        updateDashboardStats();
        renderTodoList();
    }
    
    // Load current user's To-Dos and Settings
    function loadUserData() {
        todos = JSON.parse(localStorage.getItem(`studyflow_todos_${currentUser.email}`)) || [];
        
        // Load or setup default subject categories
        const defaultCategories = [
            { name: "개인 스케줄", color: "#ff9f43" },
            { name: "교양 프랑스어", color: "#1dd1a1" },
            { name: "사랑의 심리학", color: "#ff6b6b" },
            { name: "SW 프로그래밍", color: "#54a0ff" }
        ];
        categories = JSON.parse(localStorage.getItem(`studyflow_categories_${currentUser.email}`)) || defaultCategories;
        
        alertSettings = JSON.parse(localStorage.getItem(`studyflow_alerts_${currentUser.email}`)) || {
            enabled: true,
            dayBefore: true,
            hourBefore: true
        };
        
        // Apply loaded alert settings to UI
        alertMasterToggle.checked = alertSettings.enabled;
        alertDayBefore.checked = alertSettings.dayBefore;
        alertHourBefore.checked = alertSettings.hourBefore;
        
        if (!alertSettings.enabled) {
            alertOptionsBox.classList.add('disabled');
        } else {
            alertOptionsBox.classList.remove('disabled');
        }
    }
    
    // Save current user's To-Dos and Settings to localStorage
    function saveUserData() {
        if (!currentUser) return;
        localStorage.setItem(`studyflow_todos_${currentUser.email}`, JSON.stringify(todos));
        localStorage.setItem(`studyflow_categories_${currentUser.email}`, JSON.stringify(categories));
        localStorage.setItem(`studyflow_alerts_${currentUser.email}`, JSON.stringify(alertSettings));
    }

    // Get color code matching category name
    function getCategoryColor(catName) {
        const cat = categories.find(c => c.name === catName);
        return cat ? cat.color : "#ffffff";
    }

    // ==================== DYNAMIC CATEGORIES RENDERER ====================
    function renderCategoriesUI() {
        if (!currentUser) return;
        
        // 1. Render To-Do Creation Form Dropdown
        const currentSelected = todoCategory.value;
        todoCategory.innerHTML = `<option value="" disabled selected>과목을 선택하세요</option>`;
        categories.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.name;
            opt.textContent = cat.name;
            todoCategory.appendChild(opt);
        });
        if (currentSelected && categories.some(c => c.name === currentSelected)) {
            todoCategory.value = currentSelected;
        }

        // 2. Render Main Panel Subject Filter Tabs
        const currentActiveFilter = activeFilters.category;
        
        // Ensure "전체" button is always first
        categoryFilters.innerHTML = '';
        const allBtn = document.createElement('button');
        allBtn.className = `filter-btn ${currentActiveFilter === 'all' ? 'active' : ''}`;
        allBtn.setAttribute('data-category', 'all');
        allBtn.textContent = '전체';
        categoryFilters.appendChild(allBtn);
        
        categories.forEach(cat => {
            const btn = document.createElement('button');
            btn.className = `filter-btn ${currentActiveFilter === cat.name ? 'active' : ''}`;
            btn.setAttribute('data-category', cat.name);
            btn.textContent = cat.name;
            categoryFilters.appendChild(btn);
        });
    }

    // ==================== DASHBOARD REAL-TIME ANALYTICS ====================
    function updateDashboardStats() {
        if (!currentUser) return;
        
        // 1. Overall Completion Progress
        const totalTodosCount = todos.length;
        const completedTodosCount = todos.filter(t => t.completed).length;
        const overallPct = totalTodosCount > 0 ? Math.round((completedTodosCount / totalTodosCount) * 100) : 0;
        
        overallProgressPercent.textContent = `${overallPct}%`;
        overallProgressBar.style.width = `${overallPct}%`;
        
        // 2. Render and Update Subject breakdown list
        subjectStatsList.innerHTML = '';
        
        categories.forEach(cat => {
            const subjectTodos = todos.filter(t => t.category === cat.name);
            const total = subjectTodos.length;
            const completed = subjectTodos.filter(t => t.completed).length;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            
            const statItem = document.createElement('div');
            statItem.className = 'subject-stat-item';
            statItem.setAttribute('data-subject', cat.name);
            
            statItem.innerHTML = `
                <div class="subject-stat-info">
                    <span><i class="fa-solid fa-circle subject-indicator" style="color: ${cat.color};"></i> ${cat.name}</span>
                    <span class="subject-stat-percent">${pct}% (${completed}/${total})</span>
                </div>
                <div class="subject-bar-wrapper">
                    <div class="subject-bar-fill" style="width: ${pct}%; background: ${cat.color};"></div>
                </div>
            `;
            subjectStatsList.appendChild(statItem);
        });
    }

    // ==================== SUBJECT CREATION HANDLER ====================
    subjectForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const subjectTitle = newSubjectTitle.value.trim();
        
        if (!subjectTitle) {
            showToast('입력 오류', '과목 이름을 입력해주세요.', 'alert');
            return;
        }
        
        // Overlength check
        if (subjectTitle.length > 15) {
            showToast('입력 오류', '과목 이름은 최대 15자까지 입력 가능합니다.', 'alert');
            return;
        }
        
        // Duplication Check
        const isDuplicate = categories.some(cat => cat.name.toLowerCase() === subjectTitle.toLowerCase());
        if (isDuplicate) {
            showToast('과목 개설 실패', '이미 동일한 이름의 과목이 개설되어 있습니다.', 'alert');
            return;
        }
        
        // Determine theme color sequentially from palette
        const colorIdx = categories.length % colorPalette.length;
        const color = colorPalette[colorIdx];
        
        // Register subject
        categories.push({ name: subjectTitle, color });
        saveUserData();
        
        newSubjectTitle.value = '';
        
        showToast('과목 개설 성공', `'${subjectTitle}' 과목이 새로 개설되었습니다.`, 'success');
        
        // Re-render components
        renderCategoriesUI();
        updateDashboardStats();
    });

    // ==================== AUTHENTICATION HANDLERS ====================
    // Switch between Login and Signup Cards
    goToSignup.addEventListener('click', (e) => {
        e.preventDefault();
        loginCard.classList.add('hidden');
        signupCard.classList.remove('hidden');
        signupEmail.value = '';
        signupPassword.value = '';
        signupPasswordConfirm.value = '';
    });
    
    goToLogin.addEventListener('click', (e) => {
        e.preventDefault();
        signupCard.classList.add('hidden');
        loginCard.classList.remove('hidden');
    });
    
    // Signup Submit
    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = signupEmail.value.trim();
        const password = signupPassword.value;
        const passwordConfirm = signupPasswordConfirm.value;
        
        if (password !== passwordConfirm) {
            showToast('회원가입 실패', '입력한 두 비밀번호가 일치하지 않습니다.', 'alert');
            return;
        }
        
        const userExists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
        if (userExists) {
            showToast('회원가입 실패', '이미 사용 중인 이메일 주소입니다.', 'alert');
            return;
        }
        
        const newUser = { email, password };
        users.push(newUser);
        localStorage.setItem('studyflow_users', JSON.stringify(users));
        
        showToast('회원가입 완료', '성공적으로 회원가입되었습니다. 로그인해 주세요!', 'success');
        
        signupCard.classList.add('hidden');
        loginCard.classList.remove('hidden');
        loginEmail.value = email;
        loginPassword.value = '';
        loginPassword.focus();
    });
    
    // Login Submit
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = loginEmail.value.trim();
        const password = loginPassword.value;
        const isAutoLogin = autoLoginCheck.checked;
        
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
        
        if (!user) {
            showToast('로그인 실패', '이메일 또는 비밀번호가 올바르지 않습니다.', 'alert');
            return;
        }
        
        currentUser = { email: user.email };
        
        if (isAutoLogin) {
            localStorage.setItem('studyflow_current_user', JSON.stringify(currentUser));
        } else {
            sessionStorage.setItem('studyflow_current_user', JSON.stringify(currentUser));
        }
        
        loadUserData();
        showMainSection();
        showToast('로그인 성공', `${currentUser.email}님, 오늘 하루도 집중해봐요!`, 'success');
    });
    
    // Logout Process
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('studyflow_current_user');
        sessionStorage.removeItem('studyflow_current_user');
        currentUser = null;
        todos = [];
        categories = [];
        
        showAuthSection();
        showToast('로그아웃 완료', '안전하게 로그아웃되어 세션이 종료되었습니다.', 'success');
    });

    // ==================== STAR RATING INTERACTIVITY ====================
    function setupStarRating(container, priorityInput, isEdit = false) {
        const stars = container.querySelectorAll('i');
        
        stars.forEach(star => {
            star.addEventListener('mouseenter', () => {
                const hoverVal = parseInt(star.getAttribute('data-value'));
                highlightStars(stars, hoverVal, 'hovered');
            });
            
            star.addEventListener('mouseleave', () => {
                resetStars(stars, 'hovered');
            });
            
            star.addEventListener('click', () => {
                const clickVal = parseInt(star.getAttribute('data-value'));
                priorityInput.value = clickVal;
                if (isEdit) {
                    editRatingValue = clickVal;
                } else {
                    currentRatingValue = clickVal;
                }
                highlightStars(stars, clickVal, 'active');
            });
        });
    }
    
    function highlightStars(stars, value, className) {
        stars.forEach(star => {
            const starVal = parseInt(star.getAttribute('data-value'));
            if (starVal <= value) {
                star.classList.add(className);
                if (className === 'active') {
                    star.classList.remove('fa-regular');
                    star.classList.add('fa-solid');
                }
            } else {
                star.classList.remove(className);
                if (className === 'active') {
                    star.classList.remove('fa-solid');
                    star.classList.add('fa-regular');
                }
            }
        });
    }
    
    function resetStars(stars, className) {
        stars.forEach(star => {
            star.classList.remove(className);
        });
    }
    
    function clearStars(stars, priorityInput) {
        stars.forEach(star => {
            star.classList.remove('active', 'hovered');
            star.classList.remove('fa-solid');
            star.classList.add('fa-regular');
        });
        priorityInput.value = 0;
    }
    
    setupStarRating(starRatingInput, todoPriority, false);
    setupStarRating(editStarRatingInput, editTodoPriority, true);

    // ==================== ALERT SETTINGS HANDLERS ====================
    alertMasterToggle.addEventListener('change', (e) => {
        alertSettings.enabled = e.target.checked;
        if (alertSettings.enabled) {
            alertOptionsBox.classList.remove('disabled');
        } else {
            alertOptionsBox.classList.add('disabled');
        }
        saveUserData();
        showToast('설정 변경', `알림 감지 기능이 ${alertSettings.enabled ? '활성화' : '비활성화'}되었습니다.`, 'info');
    });
    
    alertDayBefore.addEventListener('change', (e) => {
        alertSettings.dayBefore = e.target.checked;
        saveUserData();
    });
    
    alertHourBefore.addEventListener('change', (e) => {
        alertSettings.hourBefore = e.target.checked;
        saveUserData();
    });

    // ==================== TO-DO CRUD ENGINE ====================
    
    // CREATE TO-DO
    todoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const title = todoTitle.value.trim();
        const dateStr = todoDate.value;
        const timeStr = todoTime.value;
        const priority = parseInt(todoPriority.value);
        const category = todoCategory.value;
        
        if (!title) {
            showToast('입력 오류', '해야 할 일을 입력해주세요.', 'alert');
            return;
        }
        if (priority === 0) {
            showToast('입력 오류', '중요도(별점)를 선택해주세요.', 'alert');
            return;
        }
        if (!category) {
            showToast('입력 오류', '카테고리를 지정해주세요.', 'alert');
            return;
        }
        
        const dueDateTime = new Date(`${dateStr}T${timeStr}`);
        
        const newTodo = {
            id: 'todo_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            title,
            dueDate: dateStr,
            dueTime: timeStr,
            dueDateTimeValue: dueDateTime.getTime(),
            priority,
            category,
            completed: false,
            completedAt: null,
            createdAt: Date.now(),
            notifiedDayBefore: false,
            notifiedHourBefore: false
        };
        
        todos.push(newTodo);
        saveUserData();
        
        // Reset Inputs
        todoTitle.value = '';
        todoCategory.selectedIndex = 0;
        currentRatingValue = 0;
        clearStars(starRatingInput.querySelectorAll('i'), todoPriority);
        
        showToast('등록 성공', '새로운 학습 계획이 정상 등록되었습니다.', 'success');
        updateDashboardStats();
        renderTodoList();
    });
    
    // UPDATE TO-DO
    editTodoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const id = editTodoId.value;
        const title = editTodoTitle.value.trim();
        const dateStr = editTodoDate.value;
        const timeStr = editTodoTime.value;
        const priority = parseInt(editTodoPriority.value);
        
        if (priority === 0) {
            showToast('입력 오류', '중요도를 선택해 주세요.', 'alert');
            return;
        }
        
        const todoIdx = todos.findIndex(t => t.id === id);
        if (todoIdx !== -1) {
            const dueDateTime = new Date(`${dateStr}T${timeStr}`);
            const deadlineChanged = (todos[todoIdx].dueDate !== dateStr || todos[todoIdx].dueTime !== timeStr);
            
            todos[todoIdx].title = title;
            todos[todoIdx].dueDate = dateStr;
            todos[todoIdx].dueTime = timeStr;
            todos[todoIdx].dueDateTimeValue = dueDateTime.getTime();
            todos[todoIdx].priority = priority;
            
            if (deadlineChanged) {
                todos[todoIdx].notifiedDayBefore = false;
                todos[todoIdx].notifiedHourBefore = false;
            }
            
            saveUserData();
            closeEditModal();
            showToast('수정 완료', '학습 계획이 성공적으로 수정되었습니다.', 'success');
            updateDashboardStats();
            renderTodoList();
        }
    });
    
    // DELETE TO-DO CONFIRMED
    confirmDeleteBtn.addEventListener('click', () => {
        const id = deleteTodoId.value;
        todos = todos.filter(t => t.id !== id);
        saveUserData();
        closeDeleteModal();
        showToast('삭제 완료', '학습 계획이 정상 삭제 처리되었습니다.', 'success');
        updateDashboardStats();
        renderTodoList();
    });

    // ==================== MODAL CONTROLS ====================
    function openEditModal(todo) {
        editTodoId.value = todo.id;
        editTodoTitle.value = todo.title;
        editTodoDate.value = todo.dueDate;
        editTodoTime.value = todo.dueTime;
        editTodoPriority.value = todo.priority;
        editRatingValue = todo.priority;
        
        const stars = editStarRatingInput.querySelectorAll('i');
        highlightStars(stars, todo.priority, 'active');
        
        editModal.classList.remove('hidden');
    }
    
    function closeEditModal() {
        editModal.classList.add('hidden');
    }
    
    function openDeleteModal(todoId) {
        deleteTodoId.value = todoId;
        deleteModal.classList.remove('hidden');
    }
    
    function closeDeleteModal() {
        deleteModal.classList.add('hidden');
    }
    
    closeEditModalBtn.addEventListener('click', closeEditModal);
    cancelEditBtn.addEventListener('click', closeEditModal);
    
    cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    
    window.addEventListener('click', (e) => {
        if (e.target === editModal) closeEditModal();
        if (e.target === deleteModal) closeDeleteModal();
    });

    // ==================== FILTERING & RENDER ENGINE ====================
    periodFilters.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-btn')) {
            periodFilters.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            activeFilters.period = e.target.getAttribute('data-period');
            renderTodoList();
        }
    });

    // Dynamic Category filter listener (since tabs are dynamic now)
    categoryFilters.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-btn')) {
            categoryFilters.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            activeFilters.category = e.target.getAttribute('data-category');
            renderTodoList();
        }
    });

    statusFilters.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-btn')) {
            statusFilters.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            activeFilters.status = e.target.getAttribute('data-status');
            renderTodoList();
        }
    });

    todoSort.addEventListener('change', (e) => {
        activeSort = e.target.value;
        renderTodoList();
    });

    // Toggle Complete Action
    window.toggleTodoComplete = function(todoId) {
        const todoIdx = todos.findIndex(t => t.id === todoId);
        if (todoIdx !== -1) {
            const isCompleted = !todos[todoIdx].completed;
            todos[todoIdx].completed = isCompleted;
            
            if (isCompleted) {
                const now = new Date();
                const year = now.getFullYear();
                const month = String(now.getMonth() + 1).padStart(2, '0');
                const day = String(now.getDate()).padStart(2, '0');
                const hour = String(now.getHours()).padStart(2, '0');
                const minute = String(now.getMinutes()).padStart(2, '0');
                
                todos[todoIdx].completedAt = `${year}-${month}-${day} ${hour}:${minute}`;
                showToast('계획 완료!', '참 잘하셨습니다! 완료 리스트에 저장되었습니다.', 'success');
            } else {
                todos[todoIdx].completedAt = null;
                showToast('계획 되돌림', '계획을 다시 진행 중 상태로 변경했습니다.', 'info');
            }
            
            saveUserData();
            updateDashboardStats();
            renderTodoList();
        }
    };
    
    window.editTodo = function(todoId) {
        const todo = todos.find(t => t.id === todoId);
        if (todo) openEditModal(todo);
    };
    
    window.deleteTodo = function(todoId) {
        openDeleteModal(todoId);
    };

    function getTodayBounds() {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const end = start + 86400000 - 1;
        return { start, end };
    }
    
    function getWeekBounds() {
        const now = new Date();
        const day = now.getDay();
        const diff = now.getDate() - day + (day === 0 ? -6 : 1);
        
        const monday = new Date(now.setDate(diff));
        monday.setHours(0, 0, 0, 0);
        
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        sunday.setHours(23, 59, 59, 999);
        
        return { start: monday.getTime(), end: sunday.getTime() };
    }
    
    function getMonthBounds() {
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
        return { start: firstDay, end: lastDay };
    }

    // MAIN RENDER FUNCTION
    function renderTodoList() {
        if (!currentUser) return;
        
        let filteredTodos = [...todos];
        
        // 1. Period Filter
        if (activeFilters.period !== 'all') {
            const todayBounds = getTodayBounds();
            const weekBounds = getWeekBounds();
            const monthBounds = getMonthBounds();
            
            filteredTodos = filteredTodos.filter(todo => {
                const todoTime = todo.dueDateTimeValue;
                if (activeFilters.period === 'today') {
                    return todoTime >= todayBounds.start && todoTime <= todayBounds.end;
                } else if (activeFilters.period === 'week') {
                    return todoTime >= weekBounds.start && todoTime <= weekBounds.end;
                } else if (activeFilters.period === 'month') {
                    return todoTime >= monthBounds.start && todoTime <= monthBounds.end;
                }
                return true;
            });
        }
        
        // 2. Category Filter
        if (activeFilters.category !== 'all') {
            filteredTodos = filteredTodos.filter(todo => todo.category === activeFilters.category);
        }
        
        // 3. Status Filter
        if (activeFilters.status !== 'all') {
            const isCompleted = activeFilters.status === 'completed';
            filteredTodos = filteredTodos.filter(todo => todo.completed === isCompleted);
        }
        
        // 4. Sort
        if (activeSort === 'dueSoon') {
            filteredTodos.sort((a, b) => a.dueDateTimeValue - b.dueDateTimeValue);
        } else if (activeSort === 'priorityHigh') {
            filteredTodos.sort((a, b) => b.priority - a.priority);
        } else if (activeSort === 'newest') {
            filteredTodos.sort((a, b) => b.createdAt - a.createdAt);
        }
        
        // Display count
        todoCountSpan.textContent = filteredTodos.length;
        
        // Clear List Container
        todoList.innerHTML = '';
        
        if (filteredTodos.length === 0) {
            todoList.innerHTML = `
                <div class="empty-state">
                    <i class="fa-regular fa-clipboard"></i>
                    <p>등록된 할 일이 없거나 필터 조건에 맞는 항목이 없습니다.</p>
                    <span>멋진 계획을 세워 학업을 이끌어 보세요!</span>
                </div>
            `;
            return;
        }
        
        const nowTime = Date.now();
        
        filteredTodos.forEach(todo => {
            const isUrgent = !todo.completed && (todo.dueDateTimeValue - nowTime > 0) && (todo.dueDateTimeValue - nowTime <= 86400000);
            const starStr = '<i class="fa-solid fa-star"></i>'.repeat(todo.priority) + '<i class="fa-regular fa-star"></i>'.repeat(5 - todo.priority);
            
            let countdownStr = '';
            if (todo.completed) {
                countdownStr = `<span class="completed-time"><i class="fa-solid fa-check"></i> ${todo.completedAt} 완료</span>`;
            } else {
                const diffMs = todo.dueDateTimeValue - nowTime;
                if (diffMs < 0) {
                    countdownStr = `<span class="due-countdown overdue" style="color: var(--danger); font-weight: 700;">[마감 초과]</span>`;
                } else {
                    const diffHrs = Math.floor(diffMs / 3600000);
                    const diffDays = Math.floor(diffHrs / 24);
                    
                    if (diffDays > 0) {
                        countdownStr = `<span class="due-countdown">${diffDays}일 남음</span>`;
                    } else if (diffHrs > 0) {
                        const remMins = Math.floor((diffMs % 3600000) / 60000);
                        countdownStr = `<span class="due-countdown">${diffHrs}시간 ${remMins}분 남음</span>`;
                    } else {
                        const remMins = Math.floor(diffMs / 60000);
                        countdownStr = `<span class="due-countdown" style="color: var(--danger); font-weight:700;">${remMins}분 전!</span>`;
                    }
                }
            }
            
            // Get dynamically assigned color for this todo category
            const catColor = getCategoryColor(todo.category);
            
            const todoCard = document.createElement('div');
            todoCard.className = `todo-item ${todo.completed ? 'completed' : ''} ${isUrgent ? 'urgent' : ''}`;
            todoCard.setAttribute('data-subject', todo.category);
            
            // Set dynamic subject color custom CSS property
            todoCard.style.setProperty('--subject-color', catColor);
            
            todoCard.innerHTML = `
                <div class="todo-item-left">
                    <button class="todo-checkbox" onclick="toggleTodoComplete('${todo.id}')" title="완료 처리">
                        <i class="fa-solid fa-check"></i>
                    </button>
                    <div class="todo-item-details">
                        <div class="todo-item-title">${escapeHtml(todo.title)}</div>
                        <div class="todo-item-meta">
                            <span class="category-badge" style="background: ${catColor}15; color: ${catColor}; border: 1px solid ${catColor}25;">${todo.category}</span>
                            <span class="stars-display">${starStr}</span>
                            <span><i class="fa-regular fa-clock"></i> ${todo.dueDate} ${todo.dueTime}</span>
                            ${countdownStr}
                        </div>
                    </div>
                </div>
                <div class="todo-item-right">
                    <button class="action-btn action-btn-edit" onclick="editTodo('${todo.id}')" title="계획 수정" ${todo.completed ? 'disabled' : ''}>
                        <i class="fa-regular fa-pen-to-square"></i>
                    </button>
                    <button class="action-btn action-btn-delete" onclick="deleteTodo('${todo.id}')" title="계획 삭제">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            `;
            
            todoList.appendChild(todoCard);
        });
    }
    
    function escapeHtml(str) {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // ==================== MONITORING & REAL-TIME ALERTS ====================
    function startAlertEngine() {
        setInterval(() => {
            if (!currentUser || !alertSettings.enabled) return;
            
            const nowTime = Date.now();
            let stateUpdated = false;
            
            todos.forEach(todo => {
                if (todo.completed) return;
                
                const timeDiff = todo.dueDateTimeValue - nowTime;
                
                if (timeDiff > 0) {
                    if (alertSettings.dayBefore && !todo.notifiedDayBefore && timeDiff <= 86400000) {
                        todo.notifiedDayBefore = true;
                        stateUpdated = true;
                        
                        showToast(
                            `💡 [마감 24시간 전] ${todo.category}`, 
                            `'${todo.title}' 과제/일정 마감일이 하루 앞으로 다가왔습니다.`, 
                            'alert'
                        );
                    }
                    
                    if (alertSettings.hourBefore && !todo.notifiedHourBefore && timeDiff <= 3600000) {
                        todo.notifiedHourBefore = true;
                        stateUpdated = true;
                        
                        showToast(
                            `⏰ [마감 1시간 전!] ${todo.category}`, 
                            `'${todo.title}' 일정이 곧 1시간 뒤 마감됩니다. 어서 완료해주세요!`, 
                            'alert'
                        );
                    }
                }
            });
            
            if (stateUpdated) {
                saveUserData();
            }
            
            if (currentUser) {
                updateDashboardStats();
                renderTodoList();
            }
        }, 10000);
    }
    
    // Start App & Alert monitoring
    initApp();
    startAlertEngine();
});
