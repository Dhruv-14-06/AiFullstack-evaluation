import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { FiX, FiCheckCircle, FiAlertCircle, FiChevronRight, FiChevronLeft } from 'react-icons/fi';

const QuizModal = ({ node, roadmapId, onClose, onSuccess }) => {
    const [quiz, setQuiz] = useState(null);
    const [loading, setLoading] = useState(true);
    const [answers, setAnswers] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);

    useEffect(() => {
        const fetchQuiz = async () => {
            try {
                const res = await api.get(`/roadmaps/${roadmapId}/nodes/${node.id}/quiz`);
                setQuiz(res.data.questions);
            } catch (err) {
                console.error("Failed to fetch quiz", err);
            } finally {
                setLoading(false);
            }
        };
        fetchQuiz();
    }, [roadmapId, node.id]);

    const handleOptionSelect = (qId, option) => {
        setAnswers({ ...answers, [qId]: option });
    };

    const handleSubmit = async () => {
        if (Object.keys(answers).length < 3) {
            alert("Please answer all questions before submitting.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.post(`/roadmaps/${roadmapId}/nodes/${node.id}/quiz/submit`, {
                answers: answers
            });
            setResult(res.data);
            if (res.data.passed) {
                onSuccess();
            }
        } catch (err) {
            console.error("Failed to submit quiz", err);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return (
        <div className="modal-overlay" style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex',
            alignItems: 'center', justifyContent: 'center'
        }}>
            <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                <div className="spinner"></div>
                <p style={{ marginTop: '20px' }}>AI is generating your quiz questions...</p>
            </div>
        </div>
    );

    return (
        <div className="modal-overlay" style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex',
            alignItems: 'center', justifyContent: 'center', padding: '20px'
        }}>
            <div className="glass-card fade-in" style={{
                width: '100%', maxWidth: '600px', maxHeight: '90vh',
                overflowY: 'auto', padding: '32px', position: 'relative',
                border: '1px solid rgba(255,255,255,0.1)'
            }}>
                <button onClick={onClose} style={{
                    position: 'absolute', top: '20px', right: '20px',
                    background: 'none', border: 'none', color: 'var(--text-dim)', fontSize: '1.5rem'
                }}><FiX /></button>

                {!result ? (
                    <>
                        <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '8px' }}>Knowledge Check</h2>
                        <p style={{ color: 'var(--text-dim)', marginBottom: '32px' }}>
                            Pass this quiz (2/3 correct) to complete <strong>{node.title}</strong> and unlock the next topic.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                            {quiz?.map((q, idx) => (
                                <div key={q.id}>
                                    <p style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '16px' }}>
                                        {idx + 1}. {q.question}
                                    </p>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {q.options.map((opt) => {
                                            // Robustly extract just the leading letter, handling formats:
                                            // "A. text", "A) text", "A: text", "A text"
                                            const match = String(opt).match(/^([A-Da-d])[.):\s]/);
                                            const optionLetter = match ? match[1].toUpperCase() : String(opt)[0].toUpperCase();
                                            const isSelected = answers[q.id] === optionLetter;
                                            return (
                                                <button
                                                    key={opt}
                                                    onClick={() => handleOptionSelect(q.id, optionLetter)}
                                                    style={{
                                                        padding: '14px 20px',
                                                        borderRadius: '12px',
                                                        textAlign: 'left',
                                                        background: isSelected ? 'rgba(var(--accent-rgb), 0.2)' : 'rgba(255,255,255,0.05)',
                                                        border: '1px solid',
                                                        borderColor: isSelected ? 'var(--accent)' : 'var(--card-border)',
                                                        color: isSelected ? 'white' : 'var(--text-dim)',
                                                        transition: 'all 0.2s ease',
                                                        fontSize: '0.95rem'
                                                    }}
                                                >
                                                    {opt}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            onClick={handleSubmit}
                            disabled={submitting || Object.keys(answers).length < 3}
                            style={{
                                width: '100%',
                                marginTop: '40px',
                                padding: '16px',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, var(--accent), var(--accent-secondary))',
                                color: 'white',
                                fontWeight: 700,
                                border: 'none',
                                opacity: (submitting || Object.keys(answers).length < 3) ? 0.5 : 1,
                                cursor: (submitting || Object.keys(answers).length < 3) ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '10px'
                            }}
                        >
                            {submitting ? 'Evaluating...' : 'Submit Answers'}
                            {!submitting && <FiChevronRight />}
                        </button>
                    </>
                ) : (
                    <div style={{ textAlign: 'center', padding: '20px 0' }}>
                        <div style={{
                            width: '80px', height: '80px', borderRadius: '40px',
                            background: result.passed ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 24px', fontSize: '3rem',
                            color: result.passed ? 'var(--success)' : '#f87171'
                        }}>
                            {result.passed ? <FiCheckCircle /> : <FiAlertCircle />}
                        </div>

                        <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '12px' }}>
                            {result.passed ? 'Great Job!' : 'Not Quite There'}
                        </h2>
                        <p style={{ fontSize: '1.2rem', color: 'var(--text-main)', marginBottom: '8px' }}>
                            You scored <strong>{result.score} out of 3</strong>
                        </p>
                        <p style={{ color: 'var(--text-dim)', marginBottom: '40px', lineHeight: '1.5' }}>
                            {result.message}
                        </p>

                        <button
                            onClick={result.passed ? onClose : () => { setResult(null); setAnswers({}); }}
                            style={{
                                width: '100%',
                                padding: '16px',
                                borderRadius: '12px',
                                background: 'rgba(255,255,255,0.1)',
                                border: '1px solid var(--card-border)',
                                color: 'white',
                                fontWeight: 600
                            }}
                        >
                            {result.passed ? 'Continue Learning' : 'Try Again'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default QuizModal;
