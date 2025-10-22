// Advanced Student Management System - JavaScript

class StudentManager {
    constructor() {
        this.API_BASE = 'http://localhost:3000';
        this.currentPage = 1;
        this.currentFilters = {};
        this.studentsData = [];
        this.editingStudentId = null;
        this.chart = null;
        
        this.init();
    }

    async init() {
        // Show loading screen
        this.showLoading();
        
        // Initialize event listeners
        this.initEventListeners();
        
        // Load initial data
        await this.loadDashboard();
        await this.loadDepartments();
        
        // Hide loading screen
        this.hideLoading();
        
        // Show dashboard by default
        this.showSection('dashboard');
    }

    showLoading() {
        document.getElementById('loadingScreen').style.display = 'flex';
    }

    hideLoading() {
        setTimeout(() => {
            document.getElementById('loadingScreen').style.opacity = '0';
            setTimeout(() => {
                document.getElementById('loadingScreen').style.display = 'none';
            }, 500);
        }, 1000);
    }

    initEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.dataset.section;
                this.showSection(section);
                this.setActiveNavLink(link);
            });
        });

        // Search and filters
        document.getElementById('searchInput').addEventListener('input', 
            this.debounce(() => this.applyFilters(), 300)
        );
        
        document.getElementById('clearSearch').addEventListener('click', () => {
            document.getElementById('searchInput').value = '';
            this.applyFilters();
        });

        document.getElementById('applyFilters').addEventListener('click', () => {
            this.applyFilters();
        });

        // Form submissions
        document.getElementById('studentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });

        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleEditSubmit();
        });

        // Modal controls
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modalId = btn.dataset.modal;
                this.closeModal(modalId);
            });
        });

        // View controls
        document.getElementById('gridView').addEventListener('click', () => {
            this.setViewMode('grid');
        });

        document.getElementById('listView').addEventListener('click', () => {
            this.setViewMode('list');
        });

        // Pagination
        document.getElementById('prevPage').addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.loadStudents();
            }
        });

        document.getElementById('nextPage').addEventListener('click', () => {
            this.currentPage++;
            this.loadStudents();
        });

        // Cancel form
        document.getElementById('cancelForm').addEventListener('click', () => {
            this.resetForm();
        });

        // Click outside modal to close
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                }
            });
        });
    }

    showSection(sectionId) {
        // Hide all sections
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        document.getElementById(sectionId).classList.add('active');

        // Load section-specific data
        if (sectionId === 'dashboard') {
            this.loadDashboard();
        } else if (sectionId === 'students') {
            this.loadStudents();
        }
    }

    setActiveNavLink(activeLink) {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        activeLink.classList.add('active');
    }

    async loadDashboard() {
        try {
            const response = await fetch(`${this.API_BASE}/api/dashboard/stats`);
            const stats = await response.json();

            // Update stat cards
            document.getElementById('totalStudents').textContent = stats.totalStudents;
            document.getElementById('totalDepartments').textContent = stats.departmentStats.length;
            
            // Calculate average age
            const avgAge = stats.totalStudents > 0 ? 
                Math.round(stats.recentStudents.reduce((sum, s) => sum + s.age, 0) / Math.min(stats.recentStudents.length, 5)) : 0;
            document.getElementById('averageAge').textContent = avgAge;
            document.getElementById('recentStudents').textContent = Math.min(stats.recentStudents.length, 5);

            // Update recent students list
            this.updateRecentStudents(stats.recentStudents);

            // Update chart
            this.updateDepartmentChart(stats.departmentStats);

        } catch (error) {
            console.error('Error loading dashboard:', error);
            this.showToast('Error loading dashboard data', 'error');
        }
    }

    updateRecentStudents(students) {
        const container = document.getElementById('recentStudentsList');
        container.innerHTML = '';

        students.slice(0, 5).forEach(student => {
            const item = document.createElement('div');
            item.className = 'recent-item';
            item.innerHTML = `
                <h4>${student.name}</h4>
                <p>${student.department} • Age ${student.age} • ${this.formatDate(student.createdAt)}</p>
            `;
            container.appendChild(item);
        });

        if (students.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: var(--gray-500);">No students added yet</p>';
        }
    }

    updateDepartmentChart(departmentStats) {
        const ctx = document.getElementById('departmentChart').getContext('2d');
        
        if (this.chart) {
            this.chart.destroy();
        }

        const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6'];
        
        this.chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: departmentStats.map(d => d._id),
                datasets: [{
                    data: departmentStats.map(d => d.count),
                    backgroundColor: colors.slice(0, departmentStats.length),
                    borderWidth: 0,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    async loadDepartments() {
        try {
            const response = await fetch(`${this.API_BASE}/api/departments`);
            const departments = await response.json();

            // Update department filter
            const departmentFilter = document.getElementById('departmentFilter');
            departmentFilter.innerHTML = '<option value="">All Departments</option>';
            departments.forEach(dept => {
                departmentFilter.innerHTML += `<option value="${dept}">${dept}</option>`;
            });

            // Update department suggestions
            const datalist = document.getElementById('departmentSuggestions');
            datalist.innerHTML = '';
            departments.forEach(dept => {
                datalist.innerHTML += `<option value="${dept}">`;
            });

        } catch (error) {
            console.error('Error loading departments:', error);
        }
    }

    async loadStudents() {
        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: 12,
                ...this.currentFilters
            });

            const response = await fetch(`${this.API_BASE}/api/students?${params}`);
            const data = await response.json();

            this.studentsData = data.students || data; // Handle both formats
            const pagination = data.pagination;

            this.updateStudentsDisplay();
            this.updateStudentsCount();
            
            if (pagination) {
                this.updatePagination(pagination);
            }

        } catch (error) {
            console.error('Error loading students:', error);
            this.showToast('Error loading students', 'error');
        }
    }

    updateStudentsDisplay() {
        const container = document.getElementById('studentsContainer');
        const isGridView = container.classList.contains('students-grid');

        container.innerHTML = '';

        if (this.studentsData.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--gray-500);">
                    <i class="fas fa-users" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                    <h3>No students found</h3>
                    <p>Try adjusting your filters or add a new student</p>
                </div>
            `;
            return;
        }

        this.studentsData.forEach(student => {
            const studentElement = this.createStudentCard(student);
            container.appendChild(studentElement);
        });
    }

    createStudentCard(student) {
        const card = document.createElement('div');
        card.className = 'student-card';
        card.innerHTML = `
            <div class="student-avatar">
                ${student.name.charAt(0).toUpperCase()}
            </div>
            <div class="student-info">
                <h3>${student.name}</h3>
                <div class="student-details">
                    <div class="detail-item">
                        <i class="fas fa-calendar-alt"></i>
                        <span>Age: ${student.age}</span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-building"></i>
                        <span>${student.department}</span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-clock"></i>
                        <span>Added: ${this.formatDate(student.createdAt)}</span>
                    </div>
                </div>
                <div class="student-actions">
                    <button class="action-btn view-btn-action" onclick="studentManager.viewStudent('${student._id}')" title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit-btn" onclick="studentManager.editStudent('${student._id}')" title="Edit Student">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="studentManager.deleteStudent('${student._id}')" title="Delete Student">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        return card;
    }

    updateStudentsCount() {
        const count = this.studentsData.length;
        document.getElementById('studentsCount').textContent = 
            `Showing ${count} student${count !== 1 ? 's' : ''}`;
    }

    updatePagination(pagination) {
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');
        const pageNumbers = document.getElementById('pageNumbers');

        prevBtn.disabled = pagination.current === 1;
        nextBtn.disabled = pagination.current === pagination.total;

        // Update page numbers
        pageNumbers.innerHTML = '';
        for (let i = 1; i <= pagination.total; i++) {
            if (i === pagination.current || 
                i === 1 || 
                i === pagination.total || 
                (i >= pagination.current - 1 && i <= pagination.current + 1)) {
                
                const pageBtn = document.createElement('button');
                pageBtn.className = `page-number ${i === pagination.current ? 'active' : ''}`;
                pageBtn.textContent = i;
                pageBtn.addEventListener('click', () => {
                    this.currentPage = i;
                    this.loadStudents();
                });
                pageNumbers.appendChild(pageBtn);
            } else if (i === pagination.current - 2 || i === pagination.current + 2) {
                const ellipsis = document.createElement('span');
                ellipsis.textContent = '...';
                ellipsis.style.padding = '0 0.5rem';
                pageNumbers.appendChild(ellipsis);
            }
        }
    }

    applyFilters() {
        const search = document.getElementById('searchInput').value;
        const department = document.getElementById('departmentFilter').value;
        const minAge = document.getElementById('minAge').value;
        const maxAge = document.getElementById('maxAge').value;
        const sortBy = document.getElementById('sortBy').value;
        const sortOrder = document.getElementById('sortOrder').value;

        this.currentFilters = {};
        if (search) this.currentFilters.search = search;
        if (department) this.currentFilters.department = department;
        if (minAge) this.currentFilters.minAge = minAge;
        if (maxAge) this.currentFilters.maxAge = maxAge;
        if (sortBy) this.currentFilters.sortBy = sortBy;
        if (sortOrder) this.currentFilters.sortOrder = sortOrder;

        this.currentPage = 1;
        this.loadStudents();
    }

    setViewMode(mode) {
        const container = document.getElementById('studentsContainer');
        const gridBtn = document.getElementById('gridView');
        const listBtn = document.getElementById('listView');

        if (mode === 'grid') {
            container.className = 'students-grid';
            gridBtn.classList.add('active');
            listBtn.classList.remove('active');
        } else {
            container.className = 'students-list';
            listBtn.classList.add('active');
            gridBtn.classList.remove('active');
        }

        this.updateStudentsDisplay();
    }

    async handleFormSubmit() {
        const form = document.getElementById('studentForm');
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        // Validation
        if (!this.validateForm(data)) {
            return;
        }

        try {
            const url = this.editingStudentId ? 
                `${this.API_BASE}/api/students/${this.editingStudentId}` : 
                `${this.API_BASE}/api/students`;
            
            const method = this.editingStudentId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...data, age: parseInt(data.age) })
            });

            if (response.ok) {
                const action = this.editingStudentId ? 'updated' : 'added';
                this.showToast(`Student ${action} successfully!`, 'success');
                this.resetForm();
                await this.loadStudents();
                await this.loadDashboard();
                await this.loadDepartments();
            } else {
                const error = await response.json();
                this.showToast(error.error || 'Error saving student', 'error');
            }

        } catch (error) {
            console.error('Error saving student:', error);
            this.showToast('Error saving student', 'error');
        }
    }

    async handleEditSubmit() {
        const form = document.getElementById('editForm');
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);
        const studentId = document.getElementById('editStudentId').value;

        try {
            const response = await fetch(`${this.API_BASE}/api/students/${studentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...data, age: parseInt(data.age) })
            });

            if (response.ok) {
                this.showToast('Student updated successfully!', 'success');
                this.closeModal('editModal');
                await this.loadStudents();
                await this.loadDashboard();
            } else {
                const error = await response.json();
                this.showToast(error.error || 'Error updating student', 'error');
            }

        } catch (error) {
            console.error('Error updating student:', error);
            this.showToast('Error updating student', 'error');
        }
    }

    validateForm(data) {
        let isValid = true;
        
        // Clear previous errors
        document.querySelectorAll('.error-message').forEach(msg => msg.textContent = '');

        // Name validation
        if (!data.name || data.name.trim().length < 2) {
            document.getElementById('nameError').textContent = 'Name must be at least 2 characters';
            isValid = false;
        }

        // Age validation
        const age = parseInt(data.age);
        if (!age || age < 1 || age > 100) {
            document.getElementById('ageError').textContent = 'Age must be between 1 and 100';
            isValid = false;
        }

        // Department validation
        if (!data.department || data.department.trim().length < 2) {
            document.getElementById('departmentError').textContent = 'Department must be at least 2 characters';
            isValid = false;
        }

        return isValid;
    }

    resetForm() {
        document.getElementById('studentForm').reset();
        document.querySelectorAll('.error-message').forEach(msg => msg.textContent = '');
        document.getElementById('submitBtnText').textContent = 'Add Student';
        this.editingStudentId = null;
    }

    async viewStudent(id) {
        try {
            const response = await fetch(`${this.API_BASE}/api/students/${id}`);
            const student = await response.json();

            document.getElementById('modalStudentContent').innerHTML = `
                <div class="student-detail-view">
                    <div class="student-avatar" style="margin: 0 auto 1.5rem; width: 100px; height: 100px;">
                        ${student.name.charAt(0).toUpperCase()}
                    </div>
                    <div style="text-align: center;">
                        <h3 style="margin-bottom: 1rem;">${student.name}</h3>
                        <div style="display: grid; gap: 1rem; text-align: left; max-width: 300px; margin: 0 auto;">
                            <div class="detail-item">
                                <i class="fas fa-id-card"></i>
                                <span><strong>ID:</strong> ${student._id}</span>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-calendar-alt"></i>
                                <span><strong>Age:</strong> ${student.age} years</span>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-building"></i>
                                <span><strong>Department:</strong> ${student.department}</span>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-clock"></i>
                                <span><strong>Added:</strong> ${this.formatDate(student.createdAt)}</span>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-edit"></i>
                                <span><strong>Last Updated:</strong> ${this.formatDate(student.updatedAt)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            this.openModal('studentModal');

        } catch (error) {
            console.error('Error loading student details:', error);
            this.showToast('Error loading student details', 'error');
        }
    }

    editStudent(id) {
        const student = this.studentsData.find(s => s._id === id);
        if (!student) return;

        document.getElementById('editStudentId').value = student._id;
        document.getElementById('editName').value = student.name;
        document.getElementById('editAge').value = student.age;
        document.getElementById('editDepartment').value = student.department;

        this.openModal('editModal');
    }

    deleteStudent(id) {
        const student = this.studentsData.find(s => s._id === id);
        if (!student) return;

        document.getElementById('confirmMessage').textContent = 
            `Are you sure you want to delete "${student.name}"? This action cannot be undone.`;

        document.getElementById('confirmAction').onclick = async () => {
            try {
                const response = await fetch(`${this.API_BASE}/api/students/${id}`, {
                    method: 'DELETE'
                });

                if (response.ok) {
                    this.showToast('Student deleted successfully!', 'success');
                    this.closeModal('confirmModal');
                    await this.loadStudents();
                    await this.loadDashboard();
                } else {
                    this.showToast('Error deleting student', 'error');
                }

            } catch (error) {
                console.error('Error deleting student:', error);
                this.showToast('Error deleting student', 'error');
            }
        };

        this.openModal('confirmModal');
    }

    openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
        document.body.style.overflow = '';
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const messageElement = document.getElementById('toastMessage');
        
        messageElement.textContent = message;
        
        // Update toast style based on type
        toast.className = `toast ${type}`;
        
        // Show toast
        toast.classList.add('show');
        
        // Hide after 3 seconds
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.studentManager = new StudentManager();
});