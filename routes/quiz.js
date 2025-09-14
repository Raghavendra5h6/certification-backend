const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const router = express.Router();
const dbPath = path.join(__dirname, '../database/certification.db');

// Helper function to get database connection
function getDB() {
    return new sqlite3.Database(dbPath);
}

// Get all quizzes
router.get('/', (req, res) => {
    const db = getDB();
    
    db.all('SELECT * FROM quizzes ORDER BY created_at DESC', (err, quizzes) => {
        db.close();
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(quizzes);
    });
});

// Get quiz by ID with questions
router.get('/:id', (req, res) => {
    const quizId = req.params.id;
    const db = getDB();
    
    // Get quiz details
    db.get('SELECT * FROM quizzes WHERE id = ?', [quizId], (err, quiz) => {
        if (err) {
            db.close();
            return res.status(500).json({ error: 'Database error' });
        }
        
        if (!quiz) {
            db.close();
            return res.status(404).json({ error: 'Quiz not found' });
        }
        
        // Get questions for this quiz
        db.all('SELECT * FROM questions WHERE quiz_id = ? ORDER BY id', [quizId], (err, questions) => {
            db.close();
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            // Parse options JSON for each question
            const questionsWithParsedOptions = questions.map(question => ({
                ...question,
                options: JSON.parse(question.options)
            }));
            
            res.json({
                ...quiz,
                questions: questionsWithParsedOptions
            });
        });
    });
});

// Get questions for a quiz (without correct answers)
router.get('/:id/questions', (req, res) => {
    const quizId = req.params.id;
    const db = getDB();
    
    db.all(
        'SELECT id, question_text, options FROM questions WHERE quiz_id = ? ORDER BY id',
        [quizId],
        (err, questions) => {
            db.close();
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            // Parse options JSON for each question
            const questionsWithParsedOptions = questions.map(question => ({
                ...question,
                options: JSON.parse(question.options)
            }));
            
            res.json(questionsWithParsedOptions);
        }
    );
});

module.exports = router;
