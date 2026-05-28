import { supabase } from './supabase.js';

/*
 Main client-side logic for Student Task Manager.
 - Handles authentication (Supabase email/password)
 - Performs CRUD operations on `tasks` table
 - Renders task UI and binds event handlers
 The file is intentionally concise; comments mark key areas for maintainers.
*/

class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentEditingId = null;
        this.currentUser = null;
        this.authSubscription = null;
        this.init();
    }

    init() {
        // Wire up DOM event listeners and initialize UI state
        this.setupEventListeners();
        this.clearAuthStatus();
        this.setWorkspaceVisible(false);
        this.setTaskFormEnabled(false);
        this.renderEmptyState('Sign in to load your tasks.');
        this.bootstrapAuth();
    }

    setupEventListeners() {
        // Form submit (create / update task)
        document.getElementById('taskForm').addEventListener('submit', (e) => this.handleFormSubmit(e));
        // Auth form submit -> sign in
        document.getElementById('authForm').addEventListener('submit', (e) => this.handleSignIn(e));
        // Sign up button (creates account)
        document.getElementById('signUpBtn').addEventListener('click', () => this.handleSignUp());
        // Sign out action
        document.getElementById('signOutBtn').addEventListener('click', () => this.handleSignOut());
    }

    async bootstrapAuth() {
        // Read current session and subscribe to auth state changes
        const { data: { session } } = await supabase.auth.getSession();
        await this.handleAuthChange(session);

        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
            this.handleAuthChange(session);
        });

        this.authSubscription = data.subscription;
    }

    async handleAuthChange(session) {
        // Called whenever auth state changes. Updates UI and loads tasks for the signed-in user.
        this.currentUser = session?.user ?? null;
        this.currentEditingId = null;
        this.resetForm();
        this.updateAuthUI();

        if (!this.currentUser) {
            this.tasks = [];
            this.setWorkspaceVisible(false);
            this.setTaskFormEnabled(false);
            this.renderEmptyState('Sign in to manage tasks.');
            return;
        }

        this.setWorkspaceVisible(true);
        this.setTaskFormEnabled(true);
        await this.loadTasks();
    }

    updateAuthUI() {
        const authStatus = document.getElementById('authStatus');
        const userEmail = document.getElementById('userEmail');
        const signOutBtn = document.getElementById('signOutBtn');

        if (this.currentUser) {
            this.clearAuthStatus();
            userEmail.textContent = this.currentUser.email;
            signOutBtn.classList.remove('hidden');
        } else {
            this.clearAuthStatus();
            userEmail.textContent = '';
            signOutBtn.classList.add('hidden');
        }
    }

    setWorkspaceVisible(visible) {
        document.getElementById('authGate').classList.toggle('hidden', visible);
        document.getElementById('appShell').classList.toggle('hidden', !visible);
    }

    setAuthStatus(message) {
        const authStatus = document.getElementById('authStatus');
        authStatus.textContent = message;
        authStatus.classList.remove('hidden');
    }

    clearAuthStatus() {
        const authStatus = document.getElementById('authStatus');
        authStatus.textContent = '';
        authStatus.classList.add('hidden');
    }

    setTaskFormEnabled(enabled) {
        const controls = document.querySelectorAll('#taskForm input, #taskForm textarea, #taskForm select, #taskForm button');
        controls.forEach((control) => {
            control.disabled = !enabled;
        });
        if (enabled) {
            const submitBtn = document.querySelector('#taskForm button[type="submit"]');
            if (submitBtn) submitBtn.textContent = this.currentEditingId ? 'Save Changes' : 'Create Task';
        }
    }

    async handleSignIn(e) {
        e.preventDefault();

        const email = document.getElementById('authEmail').value.trim();
        const password = document.getElementById('authPassword').value;

        this.setAuthStatus('Signing you in...');

        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
            this.setAuthStatus(error.message);
            return;
        }

        this.clearAuthStatus();
        document.getElementById('authPassword').value = '';
    }

    async handleSignUp() {
        // Create a new account via Supabase auth
        const email = document.getElementById('authEmail').value.trim();
        const password = document.getElementById('authPassword').value;

        this.setAuthStatus('Creating your account...');

        const { error, data } = await supabase.auth.signUp({ email, password });
        if (error) {
            this.setAuthStatus(error.message);
            return;
        }

        // Clear password field after sign-up for privacy
        document.getElementById('authPassword').value = '';

        this.setAuthStatus('Account created successfully.');
        alert('Account created successfully.');

        // If email confirmation is required, inform the user
        if (!data.session) {
            this.setAuthStatus('Account created successfully. Check your email for a confirmation link if email confirmation is enabled.');
            alert('Account created. Check your email for a confirmation link if email confirmation is enabled.');
        }
    }

    async handleSignOut() {
        const { error } = await supabase.auth.signOut();
        if (error) {
            alert(error.message);
        }
    }

    async handleFormSubmit(e) {
        e.preventDefault();

        if (!this.currentUser) {
            alert('Please sign in before creating or editing tasks.');
            return;
        }

        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const dueDate = document.getElementById('taskDueDate').value;
        const status = document.getElementById('taskStatus').value;

        if (!title || !description || !dueDate || !status) {
            alert('All fields are required. Please fill in all fields.');
            return;
        }

        const payload = {
            title,
            description,
            due_date: dueDate,
            status,
            owner_id: this.currentUser.id
        };

        if (this.currentEditingId) {
            const { error } = await supabase
                .from('tasks')
                .update({
                    title,
                    description,
                    due_date: dueDate,
                    status,
                    updated_at: new Date().toISOString()
                })
                .eq('id', this.currentEditingId)
                .eq('owner_id', this.currentUser.id);

            if (error) {
                alert(error.message);
                return;
            }
        } else {
            const { error } = await supabase.from('tasks').insert(payload);
            if (error) {
                alert(error.message);
                return;
            }
        }

        this.resetForm();
        await this.loadTasks();
    }

    async loadTasks() {
        // Load tasks for the current authenticated user and render them
        if (!this.currentUser) {
            this.tasks = [];
            this.renderEmptyState('Sign in to manage tasks.');
            return;
        }

        this.renderEmptyState('Loading tasks...');

        const { data, error } = await supabase
            .from('tasks')
            .select('*')
            .eq('owner_id', this.currentUser.id)
            .order('due_date', { ascending: true });

        if (error) {
            alert(error.message);
            this.tasks = [];
            this.renderEmptyState('Unable to load tasks.');
            return;
        }

        this.tasks = data ?? [];
        this.renderTasks();
    }

    renderEmptyState(message) {
        const tasksList = document.getElementById('tasksList');
        tasksList.innerHTML = `<p>${this.escapeHtml(message)}</p>`;
    }

    renderTasks() {
        const tasksList = document.getElementById('tasksList');
        tasksList.innerHTML = '';

        if (!this.currentUser) {
            this.renderEmptyState('Sign in to manage tasks.');
            return;
        }

        if (this.tasks.length === 0) {
            this.renderEmptyState('No tasks yet. Create one to get started!');
            return;
        }

        this.tasks.forEach((task) => {
            const taskCard = this.createTaskCard(task);
            tasksList.appendChild(taskCard);
        });
    }

    createTaskCard(task) {
        const card = document.createElement('div');
        card.className = `task-card ${this.getStatusClass(task.status)}`;

        card.innerHTML = `
            <div class="task-header">
                <h3 class="task-title">${this.escapeHtml(task.title)}</h3>
                <span class="task-id">ID: ${this.escapeHtml(task.id)}</span>
            </div>
            <p class="task-description">${this.escapeHtml(task.description ?? '')}</p>
            <div class="task-meta">
                <div class="task-meta-item">
                    <span class="task-meta-label">Due Date:</span>
                    <span class="task-meta-value">${this.formatDate(task.due_date)}</span>
                </div>
                <div class="task-meta-item">
                    <label for="status-select-${task.id}" class="task-meta-label">Status:</label>
                    <select id="status-select-${task.id}" class="task-status-select" data-task-id="${task.id}">
                        <option value="Pending" ${task.status === 'Pending' ? 'selected' : ''}>Pending</option>
                        <option value="In Progress" ${task.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                        <option value="Completed" ${task.status === 'Completed' ? 'selected' : ''}>Completed</option>
                    </select>
                </div>
            </div>
            <div class="task-actions">
                <button class="btn-edit" type="button" data-action="edit" data-task-id="${task.id}">Edit</button>
                <button class="btn-delete" type="button" data-action="delete" data-task-id="${task.id}">Delete</button>
            </div>
        `;

        // Wire up per-task UI actions: edit, delete, inline status change
        card.querySelector('[data-action="edit"]').addEventListener('click', () => this.handleEdit(task.id));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => this.handleDelete(task.id));
        card.querySelector('.task-status-select').addEventListener('change', (e) => this.handleStatusChange(task.id, e.target.value));

        return card;
    }

    async handleStatusChange(id, newStatus) {
        if (!this.currentUser) return;

        const { error } = await supabase
            .from('tasks')
            .update({ status: newStatus, updated_at: new Date().toISOString() })
            .eq('id', id)
            .eq('owner_id', this.currentUser.id);

        if (error) {
            alert(error.message);
            await this.loadTasks();
            return;
        }

        await this.loadTasks();
    }

    handleEdit(id) {
        const task = this.tasks.find((t) => t.id === id);
        if (!task) return;

        document.getElementById('taskTitle').value = task.title ?? '';
        document.getElementById('taskDescription').value = task.description ?? '';
        document.getElementById('taskDueDate').value = task.due_date;
        document.getElementById('taskStatus').value = task.status;

        this.currentEditingId = id;
        const submitBtn = document.querySelector('#taskForm button[type="submit"]');
        if (submitBtn) submitBtn.textContent = 'Save Changes';

        document.getElementById('taskForm').scrollIntoView({ behavior: 'smooth' });
        document.getElementById('taskTitle').focus();
    }

    async handleDelete(id) {
        const task = this.tasks.find((t) => t.id === id);
        if (!task) return;

        const confirmed = confirm(
            `Are you sure you want to delete the task "${this.escapeHtml(task.title)}"?\n\nThis action cannot be undone.`
        );

        if (!confirmed) return;

        const { error } = await supabase
            .from('tasks')
            .delete()
            .eq('id', id)
            .eq('owner_id', this.currentUser.id);

        if (error) {
            alert(error.message);
            return;
        }

        await this.loadTasks();
        alert('Task deleted successfully!');
    }

    resetForm() {
        document.getElementById('taskForm').reset();
        document.getElementById('taskStatus').value = '';
        this.currentEditingId = null;
        const submitBtn = document.querySelector('#taskForm button[type="submit"]');
        if (submitBtn) submitBtn.textContent = 'Create Task';
    }

    formatDate(dateString) {
        if (!dateString) return '';

        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        return new Date(`${dateString}T00:00:00`).toLocaleDateString('en-US', options);
    }

    getStatusClass(status) {
        return String(status ?? '').toLowerCase().replace(/\s+/g, '-');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text ?? '';
        return div.innerHTML;
    }
}

const taskManager = new TaskManager();
window.taskManager = taskManager;




