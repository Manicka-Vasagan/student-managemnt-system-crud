const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const Student = require('./models/Student');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
});

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/studentcrud')
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => {
        console.log('MongoDB connection error:', err);
        console.log('Make sure MongoDB is running on localhost:27017');
    });

// Routes

// GET - Get all students with advanced filtering, sorting, and pagination
app.get('/api/students', async (req, res) => {
    try {
        const { 
            search, 
            department, 
            minAge, 
            maxAge, 
            sortBy = 'createdAt', 
            sortOrder = 'desc',
            page = 1, 
            limit = 10 
        } = req.query;

        // Build filter object
        let filter = {};
        
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { department: { $regex: search, $options: 'i' } }
            ];
        }
        
        if (department) {
            filter.department = { $regex: department, $options: 'i' };
        }
        
        if (minAge || maxAge) {
            filter.age = {};
            if (minAge) filter.age.$gte = parseInt(minAge);
            if (maxAge) filter.age.$lte = parseInt(maxAge);
        }

        // Calculate pagination
        const skip = (page - 1) * limit;
        const sortDirection = sortOrder === 'desc' ? -1 : 1;

        // Execute query
        const students = await Student.find(filter)
            .sort({ [sortBy]: sortDirection })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Student.countDocuments(filter);
        
        console.log('Found students with filters:', { filter, total, count: students.length });
        
        res.json({
            students,
            pagination: {
                current: parseInt(page),
                total: Math.ceil(total / limit),
                count: students.length,
                totalRecords: total
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Get specific student by ID
app.get('/api/students/:id', async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }
        res.json(student);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// GET - Search students by name
app.get('/api/students/search/:name', async (req, res) => {
    try {
        const students = await Student.find({
            name: { $regex: req.params.name, $options: 'i' }
        });
        res.json(students);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Get students by department
app.get('/api/departments/:department/students', async (req, res) => {
    try {
        const students = await Student.find({
            department: { $regex: req.params.department, $options: 'i' }
        });
        res.json(students);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Get dashboard statistics
app.get('/api/dashboard/stats', async (req, res) => {
    try {
        const totalStudents = await Student.countDocuments();
        
        // Students by department
        const departmentStats = await Student.aggregate([
            { $group: { _id: '$department', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);

        // Age distribution
        const ageStats = await Student.aggregate([
            {
                $group: {
                    _id: {
                        $switch: {
                            branches: [
                                { case: { $lt: ['$age', 20] }, then: 'Under 20' },
                                { case: { $lt: ['$age', 25] }, then: '20-24' },
                                { case: { $lt: ['$age', 30] }, then: '25-29' },
                                { case: { $gte: ['$age', 30] }, then: '30+' }
                            ]
                        }
                    },
                    count: { $sum: 1 }
                }
            }
        ]);

        // Recent students (last 5)
        const recentStudents = await Student.find()
            .sort({ createdAt: -1 })
            .limit(5);

        res.json({
            totalStudents,
            departmentStats,
            ageStats,
            recentStudents
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Get all departments
app.get('/api/departments', async (req, res) => {
    try {
        const departments = await Student.distinct('department');
        res.json(departments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Add new student with validation
app.post('/api/students', async (req, res) => {
    try {
        console.log('Received data:', req.body);
        
        // Validation
        const { name, age, department } = req.body;
        if (!name || !age || !department) {
            return res.status(400).json({ error: 'Name, age, and department are required' });
        }
        
        if (age < 1 || age > 100) {
            return res.status(400).json({ error: 'Age must be between 1 and 100' });
        }

        const student = new Student(req.body);
        await student.save();
        console.log('Saved student:', student);
        res.status(201).json(student);
    } catch (error) {
        console.log('Error saving student:', error);
        res.status(400).json({ error: error.message });
    }
});

// PUT - Update student
app.put('/api/students/:id', async (req, res) => {
    try {
        const { name, age, department } = req.body;
        
        // Validation
        if (age && (age < 1 || age > 100)) {
            return res.status(400).json({ error: 'Age must be between 1 and 100' });
        }

        const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }
        res.json(student);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE - Delete student
app.delete('/api/students/:id', async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }
        res.json({ message: 'Student deleted successfully' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE - Delete multiple students
app.delete('/api/students', async (req, res) => {
    try {
        const { ids } = req.body;
        await Student.deleteMany({ _id: { $in: ids } });
        res.json({ message: `${ids.length} students deleted successfully` });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Serve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Handle 404 and method not allowed errors
app.use((req, res) => {
    console.log(`Route not found: ${req.method} ${req.path}`);
    res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});