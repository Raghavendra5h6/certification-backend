const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const router = express.Router();
const dbPath = path.join(__dirname, '../database/certification.db');

// Helper function to get database connection
function getDB() {
    return new sqlite3.Database(dbPath);
}

// Submit quiz answers and calculate result
router.post('/submit', (req, res) => {
    try {
        const { userId, quizId, answers } = req.body;

        if (!userId || !quizId || !answers || !Array.isArray(answers)) {
            return res.status(400).json({ error: 'Invalid request data' });
        }

        const db = getDB();
        
        // Get quiz details and questions
        db.get('SELECT * FROM quizzes WHERE id = ?', [quizId], (err, quiz) => {
            if (err) {
                db.close();
                return res.status(500).json({ error: 'Database error' });
            }
            
            if (!quiz) {
                db.close();
                return res.status(404).json({ error: 'Quiz not found' });
            }
            
            // Get questions with correct answers
            db.all('SELECT * FROM questions WHERE quiz_id = ? ORDER BY id', [quizId], (err, questions) => {
                if (err) {
                    db.close();
                    return res.status(500).json({ error: 'Database error' });
                }
                
                // Calculate score
                let correctAnswers = 0;
                const totalQuestions = questions.length;
                
                questions.forEach((question, index) => {
                    if (answers[index] === question.correct_answer) {
                        correctAnswers++;
                    }
                });
                
                const percentage = Math.round((correctAnswers / totalQuestions) * 100);
                const passed = percentage >= quiz.passing_score;
                
                // Save result to database
                db.run(
                    'INSERT INTO results (user_id, quiz_id, score, total_questions, percentage, passed, answers) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [userId, quizId, correctAnswers, totalQuestions, percentage, passed, JSON.stringify(answers)],
                    function(err) {
                        db.close();
                        if (err) {
                            return res.status(500).json({ error: 'Failed to save result' });
                        }
                        
                        res.json({
                            resultId: this.lastID,
                            score: correctAnswers,
                            totalQuestions,
                            percentage,
                            passed,
                            passingScore: quiz.passing_score,
                            quizTitle: quiz.title
                        });
                    }
                );
            });
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get user's results
router.get('/user/:userId', (req, res) => {
    const userId = req.params.userId;
    const db = getDB();
    
    db.all(
        `SELECT r.*, q.title as quiz_title 
         FROM results r 
         JOIN quizzes q ON r.quiz_id = q.id 
         WHERE r.user_id = ? 
         ORDER BY r.completed_at DESC`,
        [userId],
        (err, results) => {
            db.close();
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            res.json(results);
        }
    );
});

// Get specific result by ID
router.get('/:resultId', (req, res) => {
    const resultId = req.params.resultId;
    const db = getDB();
    
    db.get(
        `SELECT r.*, q.title as quiz_title, u.name as user_name 
         FROM results r 
         JOIN quizzes q ON r.quiz_id = q.id 
         JOIN users u ON r.user_id = u.id 
         WHERE r.id = ?`,
        [resultId],
        (err, result) => {
            db.close();
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            if (!result) {
                return res.status(404).json({ error: 'Result not found' });
            }
            
            // Parse answers JSON
            result.answers = JSON.parse(result.answers);
            res.json(result);
        }
    );
});

module.exports = router;
