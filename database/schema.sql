-- Database schema for micro-certification platform

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Quizzes table
CREATE TABLE IF NOT EXISTS quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    total_questions INTEGER NOT NULL,
    passing_score INTEGER DEFAULT 70,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Questions table
CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER NOT NULL,
    question_text TEXT NOT NULL,
    options TEXT NOT NULL, -- JSON array of options
    correct_answer INTEGER NOT NULL, -- Index of correct option (0-based)
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (quiz_id) REFERENCES quizzes (id) ON DELETE CASCADE
);

-- Results table
CREATE TABLE IF NOT EXISTS results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    quiz_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    percentage REAL NOT NULL,
    passed BOOLEAN NOT NULL,
    answers TEXT NOT NULL, -- JSON array of user answers
    completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (quiz_id) REFERENCES quizzes (id) ON DELETE CASCADE
);

-- Insert sample quiz data
INSERT OR IGNORE INTO quizzes (id, title, description, total_questions, passing_score) VALUES 
(1, 'JavaScript Fundamentals', 'Test your knowledge of basic JavaScript concepts', 5, 60);

INSERT OR IGNORE INTO questions (quiz_id, question_text, options, correct_answer) VALUES 
(1, 'What is the correct way to declare a variable in JavaScript?', '["var x = 5", "variable x = 5", "v x = 5", "declare x = 5"]', 0),
(1, 'Which method is used to add an element to the end of an array?', '["push()", "pop()", "shift()", "unshift()"]', 0),
(1, 'What does the === operator do?', '["Assigns a value", "Compares values and types", "Compares only values", "Creates a function"]', 1),
(1, 'Which keyword is used to create a function in JavaScript?', '["function", "def", "create", "make"]', 0),
(1, 'What is the result of typeof null?', '["null", "undefined", "object", "string"]', 2);
