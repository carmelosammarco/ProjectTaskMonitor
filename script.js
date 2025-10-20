// Task Management System
class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.autoSaveInterval = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.renderTasks();
        this.updateDashboard();
        this.startAutoSave();
        this.updateLastSavedTime();
    }

    startAutoSave() {
        // Auto-save every 30 seconds
        this.autoSaveInterval = setInterval(() => {
            if (this.tasks.length > 0) {
                this.saveTasks();
            }
        }, 30000);
    }

    stopAutoSave() {
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
            this.autoSaveInterval = null;
        }
    }

    bindEvents() {
        // Task form submission
        document.getElementById('task-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });

        // Clear all tasks
        document.getElementById('clear-all').addEventListener('click', () => {
            this.clearAllTasks();
        });

        // Export tasks
        document.getElementById('export-tasks').addEventListener('click', () => {
            this.exportToJSON();
        });

        // Import tasks
        document.getElementById('import-tasks').addEventListener('change', (e) => {
            this.importFromJSON(e.target);
            // Reset the input so the same file can be selected again
            e.target.value = '';
        });
    }

    addTask() {
        const title = document.getElementById('task-title').value.trim();
        const description = document.getElementById('task-description').value.trim();
        const priority = document.getElementById('task-priority').value;

        if (!title) {
            alert('Please enter a task title');
            return;
        }

        const task = {
            id: Date.now(),
            title,
            description,
            priority,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.push(task);
        this.saveTasks();
        this.renderTasks();
        this.updateDashboard();
        this.clearForm();
        this.showNotification('Task added successfully!', 'success');
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            this.updateDashboard();
            this.showNotification(
                task.completed ? 'Task completed!' : 'Task marked as pending',
                task.completed ? 'success' : 'info'
            );
        }
    }

    deleteTask(id) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveTasks();
            this.renderTasks();
            this.updateDashboard();
            this.showNotification('Task deleted successfully!', 'danger');
        }
    }

    clearAllTasks() {
        if (this.tasks.length === 0) {
            this.showNotification('No tasks to clear!', 'info');
            return;
        }

        if (confirm('Are you sure you want to delete all tasks? This action cannot be undone.')) {
            this.tasks = [];
            this.saveTasks();
            this.renderTasks();
            this.updateDashboard();
            this.showNotification('All tasks cleared!', 'danger');
        }
    }

    cleanup() {
        this.stopAutoSave();
    }

    renderTasks() {
        const container = document.getElementById('task-container');
        
        if (this.tasks.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <p>No tasks yet. Add your first task to get started!</p>
                </div>
            `;
            return;
        }

        // Sort tasks: incomplete first, then by priority, then by creation date
        const sortedTasks = [...this.tasks].sort((a, b) => {
            if (a.completed !== b.completed) {
                return a.completed - b.completed;
            }
            
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            }
            
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        container.innerHTML = sortedTasks.map(task => `
            <div class="task-item ${task.completed ? 'completed' : ''}">
                <div class="task-header">
                    <div class="task-title">${this.escapeHtml(task.title)}</div>
                    <div class="task-priority priority-${task.priority}">
                        <i class="fas fa-${task.priority === 'high' ? 'exclamation-triangle' : task.priority === 'medium' ? 'minus' : 'arrow-down'}"></i>
                        ${task.priority.toUpperCase()}
                    </div>
                </div>
                ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
                <div class="task-actions">
                    <input 
                        type="checkbox" 
                        class="task-checkbox" 
                        ${task.completed ? 'checked' : ''} 
                        onchange="taskManager.toggleTask(${task.id})"
                    >
                    <label class="task-checkbox-label" onclick="taskManager.toggleTask(${task.id})">
                        ${task.completed ? 'Completed' : 'Mark as Complete'}
                    </label>
                    <button class="delete-btn" onclick="taskManager.deleteTask(${task.id})">
                        <i class="fas fa-trash"></i>Delete
                    </button>
                </div>
            </div>
        `).join('');
    }

    updateDashboard() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(t => t.completed).length;
        const pendingTasks = totalTasks - completedTasks;
        const progressPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        // Update stats
        document.getElementById('total-tasks').textContent = totalTasks;
        document.getElementById('completed-tasks').textContent = completedTasks;
        document.getElementById('pending-tasks').textContent = pendingTasks;

        // Update progress bar
        const progressFill = document.getElementById('progress-fill');
        const progressText = document.getElementById('progress-text');
        
        progressFill.style.width = `${progressPercentage}%`;
        progressText.textContent = `${progressPercentage}% Complete`;

        // Add completion celebration
        if (totalTasks > 0 && progressPercentage === 100) {
            this.celebrateCompletion();
        }
    }

    celebrateCompletion() {
        // Add confetti effect
        this.showNotification('🎉 Congratulations! All tasks completed! 🎉', 'success');
        
        // Add celebration animation to progress bar
        const progressFill = document.getElementById('progress-fill');
        progressFill.style.background = 'linear-gradient(90deg, #ffd700 0%, #ffed4e 100%)';
        
        setTimeout(() => {
            progressFill.style.background = 'linear-gradient(90deg, #43e97b 0%, #38f9d7 100%)';
        }, 3000);
    }

    clearForm() {
        document.getElementById('task-title').value = '';
        document.getElementById('task-description').value = '';
        document.getElementById('task-priority').value = 'low';
    }

    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                ${message}
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;

        // Add notification styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 1000;
            max-width: 400px;
            background: ${this.getNotificationColor(type)};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            animation: slideIn 0.3s ease;
        `;

        // Add notification content styles
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            .notification-content {
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .notification-close {
                background: none;
                border: none;
                color: white;
                font-size: 20px;
                cursor: pointer;
                margin-left: 15px;
                padding: 0;
                width: 20px;
                height: 20px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .notification-close:hover {
                opacity: 0.8;
            }
        `;
        document.head.appendChild(style);

        document.body.appendChild(notification);

        // Auto remove after 4 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 4000);
    }

    getNotificationColor(type) {
        const colors = {
            success: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
            danger: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
            info: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            warning: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
        };
        return colors[type] || colors.info;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveTasks() {
        const taskData = {
            version: '1.0.0',
            lastUpdated: new Date().toISOString(),
            tasks: this.tasks,
            metadata: {
                totalTasks: this.tasks.length,
                completedTasks: this.tasks.filter(t => t.completed).length,
                pendingTasks: this.tasks.filter(t => !t.completed).length
            }
        };
        
        // Save to localStorage
        localStorage.setItem('taskMonitorTasks', JSON.stringify(taskData));
        
        // Update last saved time
        this.updateLastSavedTime();
        
        // Auto-save to JSON file (download)
        this.autoSaveToJSON(taskData);
    }

    updateLastSavedTime() {
        const lastSavedElement = document.getElementById('last-saved');
        if (lastSavedElement) {
            const now = new Date();
            const timeString = now.toLocaleTimeString();
            lastSavedElement.textContent = timeString;
        }
    }

    loadTasks() {
        const saved = localStorage.getItem('taskMonitorTasks');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                // Handle both old format (array) and new format (object)
                return data.tasks || data;
            } catch (error) {
                console.error('Error loading tasks:', error);
                return [];
            }
        }
        return [];
    }

    autoSaveToJSON(data) {
        // Create a blob with the JSON data
        const jsonString = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        
        // Store the blob URL for potential download
        if (this.autoSaveUrl) {
            URL.revokeObjectURL(this.autoSaveUrl);
        }
        this.autoSaveUrl = URL.createObjectURL(blob);
    }

    exportToJSON() {
        const taskData = {
            version: '1.0.0',
            exportDate: new Date().toISOString(),
            tasks: this.tasks,
            metadata: {
                totalTasks: this.tasks.length,
                completedTasks: this.tasks.filter(t => t.completed).length,
                pendingTasks: this.tasks.filter(t => !t.completed).length,
                completionRate: this.tasks.length > 0 ? 
                    Math.round((this.tasks.filter(t => t.completed).length / this.tasks.length) * 100) : 0
            }
        };

        const jsonString = JSON.stringify(taskData, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `task-monitor-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        this.showNotification('Tasks exported successfully!', 'success');
    }

    importFromJSON(fileInput) {
        const file = fileInput.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importData = JSON.parse(e.target.result);
                
                // Validate the JSON structure
                if (!this.validateImportData(importData)) {
                    this.showNotification('Invalid file format. Please use a valid task monitor backup file.', 'danger');
                    return;
                }
                
                if (confirm('This will replace all current tasks. Continue?')) {
                    this.tasks = importData.tasks || importData;
                    this.saveTasks();
                    this.renderTasks();
                    this.updateDashboard();
                    this.showNotification('Tasks imported successfully!', 'success');
                }
            } catch (error) {
                console.error('Error importing tasks:', error);
                this.showNotification('Error importing tasks. Please check the file format.', 'danger');
            }
        };
        reader.readAsText(file);
    }

    validateImportData(data) {
        // Check if it's the new format with tasks array
        if (data.tasks && Array.isArray(data.tasks)) {
            return data.tasks.every(task => 
                task.id && 
                task.title && 
                typeof task.completed === 'boolean' &&
                ['low', 'medium', 'high'].includes(task.priority)
            );
        }
        // Check if it's the old format (direct array)
        if (Array.isArray(data)) {
            return data.every(task => 
                task.id && 
                task.title && 
                typeof task.completed === 'boolean' &&
                ['low', 'medium', 'high'].includes(task.priority)
            );
        }
        return false;
    }

    clearAllData() {
        if (confirm('This will permanently delete all tasks and cannot be undone. Continue?')) {
            this.tasks = [];
            localStorage.removeItem('taskMonitorTasks');
            this.renderTasks();
            this.updateDashboard();
            this.showNotification('All data cleared successfully!', 'danger');
        }
    }
}

// Statistics and Analytics
class TaskAnalytics {
    constructor(taskManager) {
        this.taskManager = taskManager;
    }

    getCompletionStats() {
        const tasks = this.taskManager.tasks;
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        
        return {
            total,
            completed,
            pending: total - completed,
            completionRate: total > 0 ? (completed / total) * 100 : 0
        };
    }

    getPriorityBreakdown() {
        const tasks = this.taskManager.tasks;
        return {
            high: tasks.filter(t => t.priority === 'high').length,
            medium: tasks.filter(t => t.priority === 'medium').length,
            low: tasks.filter(t => t.priority === 'low').length
        };
    }

    getProductivityInsights() {
        const tasks = this.taskManager.tasks;
        const completed = tasks.filter(t => t.completed);
        
        if (completed.length === 0) {
            return 'No completed tasks yet. Start completing tasks to see insights!';
        }

        const highPriorityCompleted = completed.filter(t => t.priority === 'high').length;
        const totalHighPriority = tasks.filter(t => t.priority === 'high').length;
        
        let insight = `You've completed ${completed.length} tasks! `;
        
        if (totalHighPriority > 0) {
            const highPriorityRate = (highPriorityCompleted / totalHighPriority) * 100;
            if (highPriorityRate >= 80) {
                insight += 'Great job focusing on high-priority tasks! 🚀';
            } else if (highPriorityRate >= 50) {
                insight += 'Good progress on high-priority tasks. Keep it up! 💪';
            } else {
                insight += 'Consider focusing more on high-priority tasks. 🎯';
            }
        }
        
        return insight;
    }
}

// Advanced Features
class AdvancedFeatures {
    constructor(taskManager) {
        this.taskManager = taskManager;
        this.setupKeyboardShortcuts();
        this.setupTaskFiltering();
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + Enter to add task quickly
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                const taskTitle = document.getElementById('task-title');
                if (taskTitle === document.activeElement && taskTitle.value.trim()) {
                    this.taskManager.addTask();
                }
            }
            
            // Ctrl/Cmd + Shift + C to clear all tasks
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') {
                e.preventDefault();
                this.taskManager.clearAllTasks();
            }
        });
    }

    setupTaskFiltering() {
        // Add filter controls (this could be expanded with UI elements)
        this.currentFilter = 'all'; // all, completed, pending, high, medium, low
    }

    filterTasks(filter) {
        this.currentFilter = filter;
        // This would integrate with the render method to show filtered tasks
    }

    exportTasks() {
        this.taskManager.exportToJSON();
    }

    importTasks(fileInput) {
        this.taskManager.importFromJSON(fileInput);
    }
}

// Initialize the application
let taskManager;
let taskAnalytics;
let advancedFeatures;

// Use requestIdleCallback for non-critical initialization
const initApp = () => {
    taskManager = new TaskManager();
    taskAnalytics = new TaskAnalytics(taskManager);
    advancedFeatures = new AdvancedFeatures(taskManager);
    
    // Add some helpful tooltips and instructions
    const taskTitle = document.getElementById('task-title');
    taskTitle.setAttribute('title', 'Press Ctrl+Enter (or Cmd+Enter on Mac) to quickly add task');
    
    // Welcome message for first-time users
    if (taskManager.tasks.length === 0) {
        setTimeout(() => {
            taskManager.showNotification('Welcome! Add your first task to get started. Use Ctrl+Enter for quick task addition.', 'info');
        }, 1000);
    }
};

// Initialize immediately if DOM is ready, otherwise wait
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// Save data before page unload
window.addEventListener('beforeunload', () => {
    if (taskManager) {
        taskManager.saveTasks();
        taskManager.cleanup();
    }
});

// Save data when page becomes hidden (mobile browsers)
document.addEventListener('visibilitychange', () => {
    if (document.hidden && taskManager) {
        taskManager.saveTasks();
    }
});

// Make taskManager globally available for inline event handlers
window.taskManager = taskManager;