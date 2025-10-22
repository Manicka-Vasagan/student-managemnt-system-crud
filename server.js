const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const Student = require('./models/Student');

const app = express();
const PORT = 3000;


// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/studentcrud')
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => {
        console.log('MongoDB connection error:', err);
        console.log('Make sure MongoDB is running on localhost:27017');
    });


// POST - Add new student
app.post('/api/students', async (req, res) => {
    try {
        console.log('Received data:', req.body);
        const student = new Student(req.body);
        console.log('Created student object:', student);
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