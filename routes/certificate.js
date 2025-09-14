const express = require('express');
const puppeteer = require('puppeteer');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const router = express.Router();
const dbPath = path.join(__dirname, '../database/certification.db');

// Helper function to get database connection
function getDB() {
    return new sqlite3.Database(dbPath);
}

// Generate certificate PDF
router.post('/generate', async (req, res) => {
    try {
        const { resultId } = req.body;

        if (!resultId) {
            return res.status(400).json({ error: 'Result ID is required' });
        }

        const db = getDB();
        
        // Get result details with user and quiz information
        db.get(
            `SELECT r.*, q.title as quiz_title, u.name as user_name 
             FROM results r 
             JOIN quizzes q ON r.quiz_id = q.id 
             JOIN users u ON r.user_id = u.id 
             WHERE r.id = ?`,
            [resultId],
            async (err, result) => {
                db.close();
                
                if (err) {
                    return res.status(500).json({ error: 'Database error' });
                }
                
                if (!result) {
                    return res.status(404).json({ error: 'Result not found' });
                }

                try {
                    // Generate certificate HTML
                    const certificateHTML = generateCertificateHTML(result);
                    
                    // Generate PDF using Puppeteer
                    const browser = await puppeteer.launch({
                        headless: true,
                        args: ['--no-sandbox', '--disable-setuid-sandbox']
                    });
                    
                    const page = await browser.newPage();
                    await page.setContent(certificateHTML, { waitUntil: 'networkidle0' });
                    
                    const pdfBuffer = await page.pdf({
                        format: 'A4',
                        printBackground: true,
                        margin: {
                            top: '0.5in',
                            right: '0.5in',
                            bottom: '0.5in',
                            left: '0.5in'
                        }
                    });
                    
                    await browser.close();
                    
                    // Set response headers for PDF download
                    res.setHeader('Content-Type', 'application/pdf');
                    res.setHeader('Content-Disposition', `attachment; filename="certificate-${result.user_name.replace(/\s+/g, '-')}-${result.quiz_title.replace(/\s+/g, '-')}.pdf"`);
                    res.setHeader('Content-Length', pdfBuffer.length);
                    
                    res.send(pdfBuffer);
                } catch (error) {
                    console.error('PDF generation error:', error);
                    res.status(500).json({ error: 'Failed to generate certificate' });
                }
            }
        );
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Generate certificate HTML template
function generateCertificateHTML(result) {
    const currentDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    const statusColor = result.passed ? '#28a745' : '#dc3545';
    const statusText = result.passed ? 'PASSED' : 'FAILED';

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Certificate of Completion</title>
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Open+Sans:wght@300;400;600&display=swap');
            
            body {
                margin: 0;
                padding: 0;
                font-family: 'Open Sans', sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            .certificate {
                background: white;
                width: 800px;
                height: 600px;
                padding: 60px;
                box-shadow: 0 20px 40px rgba(0,0,0,0.1);
                border-radius: 15px;
                position: relative;
                overflow: hidden;
            }
            
            .certificate::before {
                content: '';
                position: absolute;
                top: -50%;
                left: -50%;
                width: 200%;
                height: 200%;
                background: radial-gradient(circle, rgba(102, 126, 234, 0.1) 0%, transparent 70%);
                z-index: 0;
            }
            
            .certificate-content {
                position: relative;
                z-index: 1;
                text-align: center;
                height: 100%;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
            }
            
            .header {
                margin-bottom: 40px;
            }
            
            .title {
                font-family: 'Playfair Display', serif;
                font-size: 48px;
                font-weight: 700;
                color: #2c3e50;
                margin: 0 0 10px 0;
                text-shadow: 2px 2px 4px rgba(0,0,0,0.1);
            }
            
            .subtitle {
                font-size: 18px;
                color: #7f8c8d;
                margin: 0;
                font-weight: 300;
            }
            
            .main-content {
                flex-grow: 1;
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
            }
            
            .certificate-text {
                font-size: 20px;
                color: #34495e;
                margin-bottom: 30px;
                line-height: 1.6;
            }
            
            .student-name {
                font-family: 'Playfair Display', serif;
                font-size: 36px;
                font-weight: 700;
                color: #2c3e50;
                margin: 20px 0;
                text-decoration: underline;
                text-decoration-color: #667eea;
                text-underline-offset: 8px;
            }
            
            .quiz-details {
                background: #f8f9fa;
                padding: 30px;
                border-radius: 10px;
                margin: 30px 0;
                border-left: 5px solid #667eea;
            }
            
            .quiz-title {
                font-size: 24px;
                font-weight: 600;
                color: #2c3e50;
                margin: 0 0 15px 0;
            }
            
            .score-details {
                display: flex;
                justify-content: space-around;
                margin: 20px 0;
            }
            
            .score-item {
                text-align: center;
            }
            
            .score-label {
                font-size: 14px;
                color: #7f8c8d;
                margin: 0;
            }
            
            .score-value {
                font-size: 24px;
                font-weight: 600;
                color: #2c3e50;
                margin: 5px 0 0 0;
            }
            
            .status {
                display: inline-block;
                padding: 10px 30px;
                border-radius: 25px;
                font-weight: 600;
                font-size: 18px;
                color: white;
                background-color: ${statusColor};
                margin: 20px 0;
                box-shadow: 0 4px 8px rgba(0,0,0,0.2);
            }
            
            .footer {
                margin-top: 40px;
                border-top: 2px solid #ecf0f1;
                padding-top: 20px;
            }
            
            .date {
                font-size: 16px;
                color: #7f8c8d;
                margin: 0;
            }
            
            .signature {
                margin-top: 20px;
                font-size: 14px;
                color: #95a5a6;
            }
        </style>
    </head>
    <body>
        <div class="certificate">
            <div class="certificate-content">
                <div class="header">
                    <h1 class="title">Certificate of Completion</h1>
                    <p class="subtitle">Micro-Certification Platform</p>
                </div>
                
                <div class="main-content">
                    <p class="certificate-text">
                        This is to certify that
                    </p>
                    
                    <div class="student-name">${result.user_name}</div>
                    
                    <p class="certificate-text">
                        has successfully completed the quiz
                    </p>
                    
                    <div class="quiz-details">
                        <h2 class="quiz-title">${result.quiz_title}</h2>
                        
                        <div class="score-details">
                            <div class="score-item">
                                <p class="score-label">Score</p>
                                <p class="score-value">${result.score}/${result.total_questions}</p>
                            </div>
                            <div class="score-item">
                                <p class="score-label">Percentage</p>
                                <p class="score-value">${result.percentage}%</p>
                            </div>
                            <div class="score-item">
                                <p class="score-label">Passing Score</p>
                                <p class="score-value">70%</p>
                            </div>
                        </div>
                        
                        <div class="status">${statusText}</div>
                    </div>
                </div>
                
                <div class="footer">
                    <p class="date">Issued on ${currentDate}</p>
                    <div class="signature">
                        <p>Micro-Certification Platform</p>
                        <p>Digital Certificate</p>
                    </div>
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
}

module.exports = router;
