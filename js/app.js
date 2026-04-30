// ===== STATE =====
let subjectsData = null;
let currentSubject = null;
let currentChapter = null;
let currentTopic = null;
let currentQuiz = null;
let quizAnswers = {};
let quizTimer = null;
let quizTimeLeft = 0;

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
    await loadSubjects();
    renderHome();
    handleHashNavigation();
    window.addEventListener('hashchange', handleHashNavigation);
});

async function loadSubjects() {
    const resp = await fetch('data/subjects.json');
    const data = await resp.json();
    subjectsData = data.subjects;
}

// ===== NAVIGATION =====
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    document.getElementById(pageId).classList.remove('hidden');
    window.scrollTo(0, 0);

    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    if (pageId === 'page-home') {
        document.getElementById('nav-home')?.classList.add('active');
    } else {
        document.getElementById('nav-subjects')?.classList.add('active');
    }
}

function showHome() {
    location.hash = '';
}

function showSubjects() {
    location.hash = '#subjects';
}

function showSubject(subjectId) {
    currentSubject = subjectsData.find(s => s.id === subjectId);
    if (!currentSubject) return;
    location.hash = `#subject/${subjectId}`;
}

function showTopic(chapterId, topicId) {
    currentChapter = currentSubject.chapters.find(c => c.id === chapterId);
    currentTopic = currentChapter.topics.find(t => t.id === topicId);
    if (!currentTopic) return;
    location.hash = `#topic/${currentSubject.id}/${chapterId}/${topicId}`;
}

function handleHashNavigation() {
    const hash = location.hash.slice(1);
    if (!hash || hash === '') {
        showPage('page-home');
        renderHome();
    } else if (hash === 'subjects') {
        showPage('page-home');
        renderHome();
        setTimeout(() => document.getElementById('subject-grid')?.scrollIntoView({ behavior: 'smooth' }), 50);
    } else if (hash.startsWith('subject/')) {
        const subjectId = hash.split('/')[1];
        currentSubject = subjectsData.find(s => s.id === subjectId);
        if (currentSubject) { showPage('page-subject'); renderSubject(); }
        else { showPage('page-home'); renderHome(); }
    } else if (hash.startsWith('topic/')) {
        const parts = hash.split('/');
        currentSubject = subjectsData.find(s => s.id === parts[1]);
        if (currentSubject) {
            currentChapter = currentSubject.chapters.find(c => c.id === parts[2]);
            if (currentChapter) {
                currentTopic = currentChapter.topics.find(t => t.id === parts[3]);
                if (currentTopic) { showPage('page-topic'); renderTopic(); }
            }
        }
    }
}

// ===== MOBILE MENU =====
function toggleMobileMenu() {
    document.getElementById('mobileMenu').classList.toggle('show');
}

function closeMobileMenu() {
    document.getElementById('mobileMenu').classList.remove('show');
}

// ===== RENDER HOME =====
function renderHome() {
    if (!subjectsData) return;

    let totalChapters = 0;
    let totalTopics = 0;
    subjectsData.forEach(s => {
        totalChapters += s.chapters.length;
        s.chapters.forEach(c => { totalTopics += c.topics.length; });
    });

    document.getElementById('stat-subjects').textContent = subjectsData.length;
    document.getElementById('stat-chapters').textContent = totalChapters;
    document.getElementById('stat-topics').textContent = totalTopics;

    const grid = document.getElementById('subject-grid');
    grid.innerHTML = subjectsData.map(s => {
        const topicCount = s.chapters.reduce((acc, c) => acc + c.topics.length, 0);
        const progress = getSubjectProgress(s.id);
        return `
        <div class="subject-card" onclick="showSubject('${s.id}')" style="border-top: 4px solid ${s.color};">
            <div class="subject-card-icon">${s.icon}</div>
            <h3>${s.name}</h3>
            <div class="subject-card-info">${s.chapters.length} Chapters · ${topicCount} Topics${s.totalMarks ? ' · ' + s.totalMarks + ' Marks' : ''}</div>
            <div class="subject-card-chapters">
                <strong>${progress}%</strong> completed
            </div>
            <div class="progress-bar-container">
                <div class="progress-bar" style="width: ${progress}%; background: ${s.color};"></div>
            </div>
        </div>`;
    }).join('');
}

// ===== RENDER SUBJECT =====
function renderSubject() {
    const s = currentSubject;
    const isUrdu = s.language === 'ur';

    document.getElementById('subject-breadcrumb').innerHTML = `
        <a href="#" onclick="showHome()">Home</a>
        <span class="sep">›</span>
        <span>${s.name}</span>`;

    document.getElementById('subject-header').innerHTML = `
        <div class="subject-header-icon">${s.icon}</div>
        <div>
            <h1 ${isUrdu ? 'class="urdu-text"' : ''}>${isUrdu && s.nameUrdu ? s.nameUrdu + ' / ' : ''}${s.name}</h1>
            <div class="subject-header-meta">
                <span>📚 ${s.chapters.length} Chapters</span>
                <span>📝 ${s.totalMarks || '--'} Total Marks</span>
                ${s.mcqMarks ? `<span>☑️ MCQs: ${s.mcqMarks}</span>` : ''}
                ${s.practicalMarks ? `<span>🔬 Practical: ${s.practicalMarks}</span>` : ''}
            </div>
        </div>`;

    const chapterList = document.getElementById('chapter-list');
    chapterList.innerHTML = s.chapters.map(ch => {
        const topicItems = ch.topics.map(t => `
            <div class="topic-item" onclick="showTopic('${ch.id}', '${t.id}')">
                <div class="topic-item-left">
                    <span class="topic-id">${t.id}</span>
                    <span class="topic-name ${isUrdu ? 'urdu-text' : ''}">${isUrdu && t.titleEn ? t.titleEn + ' / ' + t.title : t.title}</span>
                </div>
                <span class="topic-slo-count">${t.slos.length} SLOs</span>
            </div>`).join('');

        return `
        <div class="chapter-card">
            <div class="chapter-header" onclick="toggleChapter('${ch.id}')">
                <div class="chapter-header-left">
                    <div class="chapter-number" style="background: ${s.colorLight}; color: ${s.color};">
                        ${ch.number}
                    </div>
                    <div>
                        <div class="chapter-title ${isUrdu ? 'urdu-text' : ''}">${isUrdu && ch.titleEn ? ch.titleEn : ch.title}</div>
                        <div class="chapter-meta">${ch.topics.length} topics · ${ch.topics.reduce((a, t) => a + t.slos.length, 0)} learning outcomes</div>
                    </div>
                </div>
                <span class="chapter-toggle" id="toggle-${ch.id}">▼</span>
            </div>
            <div class="chapter-topics" id="topics-${ch.id}">
                ${topicItems}
            </div>
        </div>`;
    }).join('');
}

function toggleChapter(chapterId) {
    const topics = document.getElementById(`topics-${chapterId}`);
    const toggle = document.getElementById(`toggle-${chapterId}`);
    topics.classList.toggle('show');
    toggle.classList.toggle('open');
}

// ===== RENDER TOPIC =====
function renderTopic() {
    const s = currentSubject;
    const ch = currentChapter;
    const t = currentTopic;
    const isUrdu = s.language === 'ur';

    document.getElementById('topic-breadcrumb').innerHTML = `
        <a href="#" onclick="showHome()">Home</a>
        <span class="sep">›</span>
        <a href="#" onclick="showSubject('${s.id}')">${s.name}</a>
        <span class="sep">›</span>
        <a href="#" onclick="showSubject('${s.id}')">Ch ${ch.number}</a>
        <span class="sep">›</span>
        <span>${isUrdu && t.titleEn ? t.titleEn : t.title}</span>`;

    document.getElementById('topic-header').innerHTML = `
        <div class="topic-header">
            <div class="topic-header-chapter" style="color: ${s.color};">
                ${s.icon} ${s.name} · Chapter ${ch.number}: ${isUrdu && ch.titleEn ? ch.titleEn : ch.title}
            </div>
            <h1 ${isUrdu ? 'class="urdu-text"' : ''}>${t.id} — ${isUrdu && t.titleEn ? t.titleEn + ' / ' + t.title : t.title}</h1>
            <div class="topic-nav-btns">
                ${getPrevNextButtons()}
            </div>
        </div>`;

    const sloItems = t.slos.map(slo => `
        <li class="slo-item">
            <span class="slo-bullet"></span>
            <span ${isUrdu ? 'class="urdu-text"' : ''}>${slo}</span>
        </li>`).join('');

    document.getElementById('topic-content').innerHTML = `
        <div class="content-card">
            <h2>🎥 Video Lesson</h2>
            <div class="video-placeholder">
                <div class="video-placeholder-icon">▶️</div>
                <p>Video content coming soon</p>
                <p style="font-size: 0.8rem; margin-top: 8px;">Topic: ${isUrdu && t.titleEn ? t.titleEn : t.title}</p>
            </div>
        </div>

        <div class="content-card">
            <h2>📖 Learning Outcomes (SLOs)</h2>
            <ul class="slo-list">${sloItems}</ul>
        </div>

        <div class="content-card">
            <h2>📝 Practice & Assessment</h2>
            <div class="quiz-actions">
                <div class="quiz-action-card" onclick="startMCQQuiz()">
                    <div class="quiz-action-icon">☑️</div>
                    <h3>MCQ Quiz</h3>
                    <p>10 multiple choice questions · 10 marks</p>
                </div>
                <div class="quiz-action-card" onclick="startTextQuiz()">
                    <div class="quiz-action-icon">📝</div>
                    <h3>Text Quiz</h3>
                    <p>Descriptive questions · Self-assessed</p>
                </div>
            </div>
        </div>

        <div class="content-card">
            <h2>📋 Study Notes</h2>
            <div style="color: var(--text-light); text-align: center; padding: 30px 0;">
                <p style="font-size: 2rem; margin-bottom: 10px;">📝</p>
                <p>Detailed notes coming soon.</p>
                <p style="font-size: 0.85rem; margin-top: 6px;">In the meantime, focus on the SLOs listed above — they tell you exactly what you need to know!</p>
            </div>
        </div>`;
}

function getPrevNextButtons() {
    const ch = currentChapter;
    const s = currentSubject;
    const topicIdx = ch.topics.indexOf(currentTopic);
    const chIdx = s.chapters.indexOf(ch);
    let html = '';

    if (topicIdx > 0) {
        const prev = ch.topics[topicIdx - 1];
        html += `<button class="btn btn-outline btn-sm" onclick="showTopic('${ch.id}', '${prev.id}')">← ${prev.id}</button>`;
    } else if (chIdx > 0) {
        const prevCh = s.chapters[chIdx - 1];
        const prevT = prevCh.topics[prevCh.topics.length - 1];
        html += `<button class="btn btn-outline btn-sm" onclick="showTopic('${prevCh.id}', '${prevT.id}')">← ${prevT.id}</button>`;
    }

    if (topicIdx < ch.topics.length - 1) {
        const next = ch.topics[topicIdx + 1];
        html += `<button class="btn btn-primary btn-sm" onclick="showTopic('${ch.id}', '${next.id}')">Next: ${next.id} →</button>`;
    } else if (chIdx < s.chapters.length - 1) {
        const nextCh = s.chapters[chIdx + 1];
        const nextT = nextCh.topics[0];
        html += `<button class="btn btn-primary btn-sm" onclick="showTopic('${nextCh.id}', '${nextT.id}')">Next: ${nextT.id} →</button>`;
    }

    return html;
}

// ===== MCQ QUIZ =====
function generateMCQs(topic, subject, count = 10) {
    const questions = [];
    const slos = topic.slos;
    const isUrdu = subject.language === 'ur';

    for (let i = 0; i < Math.min(count, slos.length); i++) {
        const slo = slos[i % slos.length];
        const q = createMCQFromSLO(slo, slos, i, isUrdu);
        questions.push(q);
    }

    // If we need more questions than SLOs, cycle through
    for (let i = slos.length; i < count; i++) {
        const slo = slos[i % slos.length];
        const q = createMCQFromSLO(slo, slos, i, isUrdu);
        questions.push(q);
    }

    return questions.slice(0, count);
}

function createMCQFromSLO(slo, allSlos, index, isUrdu) {
    // Generate contextual MCQ based on the SLO text
    const questionTemplates = [
        `Which of the following best describes: "${slo}"?`,
        `According to the syllabus, students should be able to:`,
        `Which learning outcome relates to: "${slo}"?`,
    ];

    const correctAnswer = slo;
    const wrongAnswers = allSlos
        .filter(s => s !== slo)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);

    // Ensure we have 3 wrong answers
    while (wrongAnswers.length < 3) {
        wrongAnswers.push(`Not related to ${slo.substring(0, 30)}...`);
    }

    const options = [correctAnswer, ...wrongAnswers].sort(() => Math.random() - 0.5);
    const correctIdx = options.indexOf(correctAnswer);

    return {
        question: `Q${index + 1}: Which is a correct Student Learning Outcome for this topic?`,
        options: options.map((o, i) => ({
            text: o,
            letter: String.fromCharCode(65 + i)
        })),
        correctIndex: correctIdx,
        explanation: `The correct SLO is: "${correctAnswer}"`
    };
}

function startMCQQuiz() {
    if (!currentTopic || !currentSubject) return;

    const questions = generateMCQs(currentTopic, currentSubject);
    currentQuiz = {
        type: 'mcq',
        questions: questions,
        totalMarks: 10,
        timeLimit: 600 // 10 minutes
    };
    quizAnswers = {};

    showPage('page-mcq-quiz');

    const isUrdu = currentSubject.language === 'ur';

    document.getElementById('mcq-breadcrumb').innerHTML = `
        <a href="#" onclick="showHome()">Home</a>
        <span class="sep">›</span>
        <a href="#" onclick="showSubject('${currentSubject.id}')">${currentSubject.name}</a>
        <span class="sep">›</span>
        <a href="#" onclick="showTopic('${currentChapter.id}', '${currentTopic.id}')">${currentTopic.id}</a>
        <span class="sep">›</span>
        <span>MCQ Quiz</span>`;

    renderMCQQuiz();
    startTimer(currentQuiz.timeLimit, 'mcq-timer');
}

function renderMCQQuiz() {
    const quiz = currentQuiz;
    const container = document.getElementById('mcq-quiz-container');
    const isUrdu = currentSubject.language === 'ur';

    let html = `
        <div class="quiz-header">
            <div>
                <h1>MCQ Quiz — ${currentTopic.id}: ${isUrdu && currentTopic.titleEn ? currentTopic.titleEn : currentTopic.title}</h1>
                <div class="quiz-progress">
                    <div class="quiz-progress-bar" id="mcq-progress" style="width: 0%"></div>
                </div>
            </div>
            <div class="quiz-timer" id="mcq-timer">10:00</div>
        </div>`;

    quiz.questions.forEach((q, i) => {
        html += `
        <div class="question-card" id="mcq-q-${i}">
            <div class="question-number">Question ${i + 1} of ${quiz.questions.length}</div>
            <div class="question-text">${q.question}</div>
            <ul class="options-list">
                ${q.options.map((opt, j) => `
                    <li class="option-item" id="mcq-opt-${i}-${j}" onclick="selectMCQOption(${i}, ${j})">
                        <span class="option-letter">${opt.letter}</span>
                        <span>${opt.text}</span>
                    </li>`).join('')}
            </ul>
        </div>`;
    });

    html += `
        <div class="quiz-submit">
            <button class="btn btn-primary btn-lg" onclick="submitMCQQuiz()">Submit Quiz</button>
        </div>`;

    container.innerHTML = html;
}

function selectMCQOption(qIndex, optIndex) {
    // Remove previous selection
    for (let i = 0; i < 4; i++) {
        document.getElementById(`mcq-opt-${qIndex}-${i}`)?.classList.remove('selected');
    }
    document.getElementById(`mcq-opt-${qIndex}-${optIndex}`)?.classList.add('selected');
    quizAnswers[qIndex] = optIndex;

    // Update progress
    const answered = Object.keys(quizAnswers).length;
    const total = currentQuiz.questions.length;
    const pbar = document.getElementById('mcq-progress');
    if (pbar) pbar.style.width = `${(answered / total) * 100}%`;
}

function submitMCQQuiz() {
    clearInterval(quizTimer);

    let correct = 0;
    const results = [];

    currentQuiz.questions.forEach((q, i) => {
        const selected = quizAnswers[i];
        const isCorrect = selected === q.correctIndex;
        if (isCorrect) correct++;

        results.push({
            question: q.question,
            selectedAnswer: selected !== undefined ? q.options[selected].text : 'Not answered',
            correctAnswer: q.options[q.correctIndex].text,
            isCorrect: isCorrect,
            explanation: q.explanation
        });

        // Show correct/incorrect on the quiz page
        if (selected !== undefined) {
            const optEl = document.getElementById(`mcq-opt-${i}-${selected}`);
            if (optEl) optEl.classList.add(isCorrect ? 'correct' : 'incorrect');
        }
        const correctEl = document.getElementById(`mcq-opt-${i}-${q.correctIndex}`);
        if (correctEl) correctEl.classList.add('correct');
    });

    showResults({
        type: 'MCQ Quiz',
        topic: currentTopic,
        chapter: currentChapter,
        subject: currentSubject,
        score: correct,
        total: currentQuiz.questions.length,
        totalMarks: currentQuiz.totalMarks,
        results: results
    });
}

// ===== TEXT QUIZ =====
function generateTextQuestions(topic, subject) {
    const questions = [];
    const slos = topic.slos;
    const isUrdu = subject.language === 'ur';

    const templates = [
        { prefix: 'Define and explain: ', marks: 4 },
        { prefix: 'Describe in detail: ', marks: 5 },
        { prefix: 'Discuss with examples: ', marks: 6 },
        { prefix: 'Compare and contrast: ', marks: 5 },
        { prefix: 'Explain with a diagram (if applicable): ', marks: 5 },
    ];

    for (let i = 0; i < Math.min(8, slos.length); i++) {
        const template = templates[i % templates.length];
        questions.push({
            question: template.prefix + slos[i],
            marks: template.marks,
            modelAnswer: `Students should be able to: ${slos[i]}. Provide a detailed explanation with examples and relevant concepts covered in class.`
        });
    }

    return questions;
}

function startTextQuiz() {
    if (!currentTopic || !currentSubject) return;

    const questions = generateTextQuestions(currentTopic, currentSubject);
    const totalMarks = questions.reduce((a, q) => a + q.marks, 0);

    currentQuiz = {
        type: 'text',
        questions: questions,
        totalMarks: totalMarks,
        timeLimit: 2400 // 40 minutes
    };
    quizAnswers = {};

    showPage('page-text-quiz');

    document.getElementById('text-quiz-breadcrumb').innerHTML = `
        <a href="#" onclick="showHome()">Home</a>
        <span class="sep">›</span>
        <a href="#" onclick="showSubject('${currentSubject.id}')">${currentSubject.name}</a>
        <span class="sep">›</span>
        <a href="#" onclick="showTopic('${currentChapter.id}', '${currentTopic.id}')">${currentTopic.id}</a>
        <span class="sep">›</span>
        <span>Text Quiz</span>`;

    renderTextQuiz();
    startTimer(currentQuiz.timeLimit, 'text-timer');
}

function renderTextQuiz() {
    const quiz = currentQuiz;
    const container = document.getElementById('text-quiz-container');
    const isUrdu = currentSubject.language === 'ur';

    let html = `
        <div class="quiz-header">
            <div>
                <h1>Descriptive Quiz — ${currentTopic.id}: ${isUrdu && currentTopic.titleEn ? currentTopic.titleEn : currentTopic.title}</h1>
                <p style="font-size: 0.85rem; color: var(--text-light); margin-top: 4px;">
                    Total Marks: ${quiz.totalMarks} · Write detailed answers for each question
                </p>
            </div>
            <div class="quiz-timer" id="text-timer">40:00</div>
        </div>`;

    quiz.questions.forEach((q, i) => {
        html += `
        <div class="question-card">
            <div class="question-number">Question ${i + 1} · ${q.marks} Marks</div>
            <div class="question-text" ${isUrdu ? 'dir="rtl"' : ''}>${q.question}</div>
            <textarea class="text-answer" ${isUrdu ? 'dir="rtl"' : ''} 
                placeholder="${isUrdu ? 'یہاں اپنا جواب لکھیں...' : 'Write your answer here...'}"
                oninput="quizAnswers[${i}] = this.value"></textarea>
        </div>`;
    });

    html += `
        <div class="quiz-submit">
            <button class="btn btn-primary btn-lg" onclick="submitTextQuiz()">Show Model Answers</button>
        </div>`;

    container.innerHTML = html;
}

function submitTextQuiz() {
    clearInterval(quizTimer);

    const quiz = currentQuiz;
    const results = [];

    quiz.questions.forEach((q, i) => {
        const answer = quizAnswers[i] || '';
        results.push({
            question: q.question,
            studentAnswer: answer,
            modelAnswer: q.modelAnswer,
            marks: q.marks,
            answered: answer.trim().length > 0
        });
    });

    // Show model answers inline
    const container = document.getElementById('text-quiz-container');
    quiz.questions.forEach((q, i) => {
        const cards = container.querySelectorAll('.question-card');
        if (cards[i]) {
            const modelDiv = document.createElement('div');
            modelDiv.className = 'model-answer';
            modelDiv.innerHTML = `
                <h4>Model Answer (${q.marks} marks)</h4>
                <p>${q.modelAnswer}</p>`;
            cards[i].appendChild(modelDiv);
        }
    });

    // Replace submit button
    const submitDiv = container.querySelector('.quiz-submit');
    if (submitDiv) {
        submitDiv.innerHTML = `
            <p style="color: var(--text-light); margin-bottom: 16px;">Compare your answers with the model answers above. Grade yourself honestly!</p>
            <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                <button class="btn btn-outline" onclick="showTopic('${currentChapter.id}', '${currentTopic.id}')">← Back to Topic</button>
                <button class="btn btn-primary" onclick="showSubject('${currentSubject.id}')">All Chapters</button>
            </div>`;
    }
}

// ===== FULL MOCK PAPER =====
function startFullPaper() {
    if (!currentSubject) return;

    const questions = generateFullPaper(currentSubject);
    currentQuiz = {
        type: 'full-paper',
        questions: questions.mcqs,
        crqs: questions.crqs,
        erqs: questions.erqs,
        totalMarks: currentSubject.totalMarks || 75,
        timeLimit: currentSubject.totalMarks >= 75 ? 9000 : 5400 // 2.5 or 1.5 hours
    };
    quizAnswers = {};

    showPage('page-full-paper');

    document.getElementById('paper-breadcrumb').innerHTML = `
        <a href="#" onclick="showHome()">Home</a>
        <span class="sep">›</span>
        <a href="#" onclick="showSubject('${currentSubject.id}')">${currentSubject.name}</a>
        <span class="sep">›</span>
        <span>Full Mock Paper</span>`;

    renderFullPaper();
    startTimer(currentQuiz.timeLimit, 'paper-timer');
}

function generateFullPaper(subject) {
    const mcqs = [];
    const crqs = [];
    const erqs = [];
    const isUrdu = subject.language === 'ur';

    subject.chapters.forEach(ch => {
        ch.topics.forEach(t => {
            // Generate 1-2 MCQs per topic
            t.slos.forEach((slo, i) => {
                if (i < 2) {
                    const wrongOptions = t.slos
                        .filter(s => s !== slo)
                        .sort(() => Math.random() - 0.5)
                        .slice(0, 3);
                    while (wrongOptions.length < 3) wrongOptions.push('None of the above');
                    const options = [slo, ...wrongOptions].sort(() => Math.random() - 0.5);

                    mcqs.push({
                        chapter: ch.number,
                        question: `[Ch ${ch.number}] Which is correct about: ${slo.substring(0, 60)}${slo.length > 60 ? '...' : ''}?`,
                        options: options.map((o, idx) => ({
                            text: o, letter: String.fromCharCode(65 + idx)
                        })),
                        correctIndex: options.indexOf(slo)
                    });
                }
            });

            // Generate CRQs
            if (t.slos.length >= 2) {
                crqs.push({
                    chapter: ch.number,
                    chapterTitle: isUrdu && ch.titleEn ? ch.titleEn : ch.title,
                    question: `[Ch ${ch.number}] Explain the following: ${t.slos.slice(0, 2).join('; ')}`,
                    marks: 3,
                    modelAnswer: `Detailed explanation of: ${t.slos.slice(0, 2).join('. ')}`
                });
            }

            // Generate ERQs
            if (t.slos.length >= 3) {
                erqs.push({
                    chapter: ch.number,
                    chapterTitle: isUrdu && ch.titleEn ? ch.titleEn : ch.title,
                    question: `[Ch ${ch.number}] Write a comprehensive answer covering: ${t.slos.slice(0, 3).join('; ')}`,
                    marks: 6,
                    modelAnswer: `Full detailed answer covering: ${t.slos.slice(0, 3).join('. ')}`
                });
            }
        });
    });

    // Limit to appropriate amounts based on exam scheme
    const mcqLimit = subject.mcqMarks || 30;
    const crqLimit = 5;
    const erqLimit = 2;

    return {
        mcqs: mcqs.sort(() => Math.random() - 0.5).slice(0, mcqLimit),
        crqs: crqs.sort(() => Math.random() - 0.5).slice(0, crqLimit),
        erqs: erqs.sort(() => Math.random() - 0.5).slice(0, erqLimit)
    };
}

function renderFullPaper() {
    const quiz = currentQuiz;
    const container = document.getElementById('full-paper-container');
    const s = currentSubject;
    const isUrdu = s.language === 'ur';
    const timeStr = Math.floor(quiz.timeLimit / 3600) + ':' + String(Math.floor((quiz.timeLimit % 3600) / 60)).padStart(2, '0');

    let html = `
        <div class="quiz-header">
            <div>
                <h1>${s.icon} ${s.name} — Full Mock Paper</h1>
                <p style="font-size: 0.85rem; color: var(--text-light); margin-top: 4px;">
                    Total Marks: ${quiz.totalMarks} · Time: ${timeStr}
                </p>
            </div>
            <div class="quiz-timer" id="paper-timer">${timeStr}:00</div>
        </div>`;

    // Section A: MCQs
    html += `<div class="question-card"><h2 style="margin-bottom: 0;">Section A — Multiple Choice Questions (${quiz.questions.length} marks)</h2></div>`;

    quiz.questions.forEach((q, i) => {
        html += `
        <div class="question-card" id="paper-mcq-${i}">
            <div class="question-number">MCQ ${i + 1}</div>
            <div class="question-text">${q.question}</div>
            <ul class="options-list">
                ${q.options.map((opt, j) => `
                    <li class="option-item" id="paper-opt-${i}-${j}" onclick="selectPaperMCQ(${i}, ${j})">
                        <span class="option-letter">${opt.letter}</span>
                        <span>${opt.text}</span>
                    </li>`).join('')}
            </ul>
        </div>`;
    });

    // Section B: CRQs
    if (quiz.crqs && quiz.crqs.length > 0) {
        html += `<div class="question-card"><h2 style="margin-bottom: 0;">Section B — Constructed Response Questions</h2></div>`;
        quiz.crqs.forEach((q, i) => {
            html += `
            <div class="question-card">
                <div class="question-number">CRQ ${i + 1} · ${q.marks} Marks · ${q.chapterTitle}</div>
                <div class="question-text" ${isUrdu ? 'dir="rtl"' : ''}>${q.question}</div>
                <textarea class="text-answer" ${isUrdu ? 'dir="rtl"' : ''} 
                    placeholder="${isUrdu ? 'یہاں جواب لکھیں...' : 'Write your answer here...'}"
                    oninput="quizAnswers['crq_${i}'] = this.value"></textarea>
            </div>`;
        });
    }

    // Section C: ERQs
    if (quiz.erqs && quiz.erqs.length > 0) {
        html += `<div class="question-card"><h2 style="margin-bottom: 0;">Section C — Extended Response Questions</h2></div>`;
        quiz.erqs.forEach((q, i) => {
            html += `
            <div class="question-card">
                <div class="question-number">ERQ ${i + 1} · ${q.marks} Marks · ${q.chapterTitle}</div>
                <div class="question-text" ${isUrdu ? 'dir="rtl"' : ''}>${q.question}</div>
                <textarea class="text-answer" ${isUrdu ? 'dir="rtl"' : ''} style="min-height: 200px;"
                    placeholder="${isUrdu ? 'یہاں تفصیلی جواب لکھیں...' : 'Write your detailed answer here...'}"
                    oninput="quizAnswers['erq_${i}'] = this.value"></textarea>
            </div>`;
        });
    }

    html += `
        <div class="quiz-submit">
            <button class="btn btn-primary btn-lg" onclick="submitFullPaper()">Submit Paper</button>
        </div>`;

    container.innerHTML = html;
}

function selectPaperMCQ(qIndex, optIndex) {
    for (let i = 0; i < 4; i++) {
        document.getElementById(`paper-opt-${qIndex}-${i}`)?.classList.remove('selected');
    }
    document.getElementById(`paper-opt-${qIndex}-${optIndex}`)?.classList.add('selected');
    quizAnswers[`mcq_${qIndex}`] = optIndex;
}

function submitFullPaper() {
    clearInterval(quizTimer);

    let mcqCorrect = 0;
    const quiz = currentQuiz;

    quiz.questions.forEach((q, i) => {
        const selected = quizAnswers[`mcq_${i}`];
        if (selected === q.correctIndex) mcqCorrect++;

        if (selected !== undefined) {
            const optEl = document.getElementById(`paper-opt-${i}-${selected}`);
            if (optEl) optEl.classList.add(selected === q.correctIndex ? 'correct' : 'incorrect');
        }
        const correctEl = document.getElementById(`paper-opt-${i}-${q.correctIndex}`);
        if (correctEl) correctEl.classList.add('correct');
    });

    // Show model answers for CRQs and ERQs
    const container = document.getElementById('full-paper-container');
    const cards = container.querySelectorAll('.question-card');

    let cardIdx = 1 + quiz.questions.length; // Skip header + MCQs
    if (quiz.crqs && quiz.crqs.length > 0) {
        cardIdx++; // Skip CRQ header
        quiz.crqs.forEach((q, i) => {
            if (cards[cardIdx]) {
                const modelDiv = document.createElement('div');
                modelDiv.className = 'model-answer';
                modelDiv.innerHTML = `<h4>Model Answer (${q.marks} marks)</h4><p>${q.modelAnswer}</p>`;
                cards[cardIdx].appendChild(modelDiv);
            }
            cardIdx++;
        });
    }

    if (quiz.erqs && quiz.erqs.length > 0) {
        cardIdx++; // Skip ERQ header
        quiz.erqs.forEach((q, i) => {
            if (cards[cardIdx]) {
                const modelDiv = document.createElement('div');
                modelDiv.className = 'model-answer';
                modelDiv.innerHTML = `<h4>Model Answer (${q.marks} marks)</h4><p>${q.modelAnswer}</p>`;
                cards[cardIdx].appendChild(modelDiv);
            }
            cardIdx++;
        });
    }

    // Show results summary
    showResults({
        type: 'Full Mock Paper',
        subject: currentSubject,
        score: mcqCorrect,
        total: quiz.questions.length,
        totalMarks: quiz.totalMarks,
        mcqScore: mcqCorrect,
        mcqTotal: quiz.questions.length,
        note: 'MCQ section auto-graded. CRQ/ERQ sections show model answers — grade yourself honestly!',
        results: []
    });
}

// ===== RESULTS =====
function showResults(data) {
    showPage('page-results');
    const container = document.getElementById('results-container');

    const percentage = Math.round((data.score / data.total) * 100);
    let grade, gradeColor, message;

    if (percentage >= 90) { grade = 'A+'; gradeColor = '#22c55e'; message = 'Outstanding! Excellent performance!'; }
    else if (percentage >= 80) { grade = 'A'; gradeColor = '#22c55e'; message = 'Great job! Very well done!'; }
    else if (percentage >= 70) { grade = 'B'; gradeColor = '#3b82f6'; message = 'Good work! Keep it up!'; }
    else if (percentage >= 60) { grade = 'C'; gradeColor = '#f59e0b'; message = 'Fair. More practice needed.'; }
    else if (percentage >= 50) { grade = 'D'; gradeColor = '#f97316'; message = 'You need to study more. Review the SLOs.'; }
    else { grade = 'F'; gradeColor = '#ef4444'; message = 'Don\'t worry — review the topics and try again!'; }

    let html = `
        <div class="results-header">
            <div class="results-score-circle" style="border-color: ${gradeColor};">
                <span class="results-score-number" style="color: ${gradeColor};">${data.score}</span>
                <span class="results-score-total">out of ${data.total}</span>
            </div>
            <div class="results-grade" style="color: ${gradeColor};">${grade} — ${percentage}%</div>
            <p class="results-message">${message}</p>
            ${data.note ? `<p style="font-size: 0.85rem; color: var(--text-light); margin-top: 8px;">${data.note}</p>` : ''}
        </div>`;

    if (data.results && data.results.length > 0) {
        html += `
        <div class="results-breakdown">
            <h3>Answer Review</h3>
            ${data.results.map((r, i) => `
                <div class="results-question">
                    <span class="results-icon">${r.isCorrect ? '✅' : '❌'}</span>
                    <div class="results-q-text">
                        <strong>Q${i + 1}:</strong> ${r.isCorrect ? 'Correct' : `Wrong — Correct answer: ${r.correctAnswer}`}
                    </div>
                </div>`).join('')}
        </div>`;
    }

    html += `
        <div class="results-actions">
            ${data.topic ? `<button class="btn btn-outline" onclick="showTopic('${data.chapter.id}', '${data.topic.id}')">← Back to Topic</button>` : ''}
            <button class="btn btn-primary" onclick="showSubject('${data.subject.id}')">All Chapters</button>
            <button class="btn btn-outline" onclick="showHome()">Home</button>
        </div>`;

    container.innerHTML = html;

    // Save progress
    if (data.topic) {
        saveProgress(data.subject.id, data.chapter.id, data.topic.id, percentage);
    }
}

// ===== TIMER =====
function startTimer(seconds, elementId) {
    clearInterval(quizTimer);
    quizTimeLeft = seconds;
    updateTimerDisplay(elementId);

    quizTimer = setInterval(() => {
        quizTimeLeft--;
        if (quizTimeLeft <= 0) {
            clearInterval(quizTimer);
            quizTimeLeft = 0;
        }
        updateTimerDisplay(elementId);
    }, 1000);
}

function updateTimerDisplay(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const hrs = Math.floor(quizTimeLeft / 3600);
    const mins = Math.floor((quizTimeLeft % 3600) / 60);
    const secs = quizTimeLeft % 60;

    if (hrs > 0) {
        el.textContent = `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    } else {
        el.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    if (quizTimeLeft < 60) {
        el.style.background = '#ef4444';
    } else if (quizTimeLeft < 300) {
        el.style.background = '#f59e0b';
    }
}

// ===== PROGRESS TRACKING =====
function saveProgress(subjectId, chapterId, topicId, score) {
    const key = `akueb_progress_${subjectId}`;
    const existing = JSON.parse(localStorage.getItem(key) || '{}');
    const topicKey = `${chapterId}_${topicId}`;

    if (!existing[topicKey] || score > existing[topicKey]) {
        existing[topicKey] = score;
    }
    localStorage.setItem(key, JSON.stringify(existing));
}

function getSubjectProgress(subjectId) {
    const subject = subjectsData.find(s => s.id === subjectId);
    if (!subject) return 0;

    const key = `akueb_progress_${subjectId}`;
    const progress = JSON.parse(localStorage.getItem(key) || '{}');
    const totalTopics = subject.chapters.reduce((acc, ch) => acc + ch.topics.length, 0);

    if (totalTopics === 0) return 0;

    const completedTopics = Object.keys(progress).length;
    return Math.round((completedTopics / totalTopics) * 100);
}
