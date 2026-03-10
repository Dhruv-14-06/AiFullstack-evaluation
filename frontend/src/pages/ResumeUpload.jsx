import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { FiUploadCloud, FiFileText, FiCheck, FiRefreshCw, FiAlertCircle } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const ResumeUpload = () => {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [fetchingStored, setFetchingStored] = useState(true);
    const [result, setResult] = useState(null);
    const [showUploadForm, setShowUploadForm] = useState(false);

    // On mount, try to fetch previously stored skills
    useEffect(() => {
        const loadStoredSkills = async () => {
            try {
                const res = await api.get('/users/resume-skills');
                if (res.data.extracted_skills && res.data.extracted_skills.length > 0) {
                    setResult(res.data);
                } else {
                    // No skills stored yet — show upload form directly
                    setShowUploadForm(true);
                }
            } catch (err) {
                // Error or not a learner, just show upload form
                setShowUploadForm(true);
            } finally {
                setFetchingStored(false);
            }
        };
        loadStoredSkills();
    }, []);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file) return;

        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await api.post('/users/resume', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setResult(res.data);
            setShowUploadForm(false);
            toast.success('Resume analyzed and skills saved!');
        } catch (err) {
            console.error("Upload failed", err);
        } finally {
            setLoading(false);
        }
    };

    if (fetchingStored) {
        return (
            <div className="fade-in" style={{ textAlign: 'center', padding: '80px' }}>
                <p style={{ color: 'var(--text-dim)' }}>Loading your skill profile...</p>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <header style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px' }}>Resume Parser</h2>
                    <p style={{ color: 'var(--text-dim)' }}>
                        {result ? 'Your skills are saved. Matching roadmaps are shown below.' : 'Upload your resume to extract skills and find matching roadmaps.'}
                    </p>
                </div>
                {result && !showUploadForm && (
                    <button
                        className="btn-secondary"
                        onClick={() => { setShowUploadForm(true); setFile(null); }}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontSize: '0.9rem', whiteSpace: 'nowrap' }}
                    >
                        <FiRefreshCw /> Re-upload Resume
                    </button>
                )}
            </header>

            {/* Upload Form (shown initially or when re-uploading) */}
            {showUploadForm && (
                <div className="glass-card fade-in" style={{ padding: '60px', textAlign: 'center', maxWidth: '800px', margin: '0 auto 40px' }}>
                    <FiUploadCloud style={{ fontSize: '4rem', color: 'var(--primary)', marginBottom: '24px' }} />
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>
                        {result ? 'Re-upload Your Resume' : 'Upload Your Resume'}
                    </h3>
                    <p style={{ color: 'var(--text-dim)', marginBottom: '32px' }}>Supported formats: PDF, DOCX (Max 5MB)</p>

                    <form onSubmit={handleUpload}>
                        <div style={{ marginBottom: '24px' }}>
                            <input
                                type="file"
                                id="resume-input"
                                onChange={handleFileChange}
                                style={{ display: 'none' }}
                                accept=".pdf,.docx,.txt"
                            />
                            <label
                                htmlFor="resume-input"
                                style={{
                                    display: 'inline-block',
                                    padding: '16px 32px',
                                    background: 'rgba(255,255,255,0.05)',
                                    border: '2px dashed var(--card-border)',
                                    borderRadius: '16px',
                                    cursor: 'pointer',
                                    width: '100%',
                                    maxWidth: '400px',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                {file ? (
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                        <FiFileText color="var(--accent)" /> {file.name}
                                    </div>
                                ) : 'Select Resume File'}
                            </label>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
                            {result && (
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => setShowUploadForm(false)}
                                    style={{ padding: '12px 24px' }}
                                >
                                    Cancel
                                </button>
                            )}
                            <button
                                type="submit"
                                className="btn-primary"
                                disabled={!file || loading}
                                style={{ padding: '12px 36px' }}
                            >
                                {loading ? 'Processing with AI...' : 'Analyze My Skills'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Results — Skills + Roadmaps */}
            {result && !showUploadForm && (
                <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                    <div className="glass-card" style={{ padding: '32px' }}>
                        <h4 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center' }}>
                            <FiCheck color="var(--success)" style={{ marginRight: '10px' }} /> Extracted Skills
                        </h4>
                        {result.extracted_skills.length === 0 ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-dim)' }}>
                                <FiAlertCircle /> No skills found in this resume.
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {result.extracted_skills.map((skill, i) => (
                                    <span key={i} style={{
                                        padding: '6px 16px',
                                        background: 'rgba(33, 147, 176, 0.1)',
                                        color: 'var(--accent)',
                                        borderRadius: '20px',
                                        fontSize: '0.85rem',
                                        fontWeight: 600
                                    }}>{skill}</span>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="glass-card" style={{ padding: '32px' }}>
                        <h4 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '24px' }}>Matching Roadmaps</h4>
                        {result.suggested_roadmaps.length === 0 ? (
                            <p style={{ color: 'var(--text-dim)' }}>No matching roadmaps found for your current skills.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {result.suggested_roadmaps.map((rm) => (
                                    <div
                                        key={rm.roadmap_id}
                                        style={{
                                            padding: '20px',
                                            background: 'rgba(255,255,255,0.03)',
                                            border: '1px solid var(--card-border)',
                                            borderRadius: '16px',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            transition: 'all 0.2s ease'
                                        }}
                                    >
                                        <Link to={`/roadmaps/${rm.roadmap_id}`} style={{ flex: 1, textDecoration: 'none', color: 'inherit' }}>
                                            <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>{rm.roadmap_title}</div>
                                            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                                                {rm.matching_skills.slice(0, 4).join(', ')}{rm.matching_skills.length > 4 ? ` +${rm.matching_skills.length - 4} more` : ''}
                                            </div>
                                        </Link>

                                        <button
                                            onClick={async (e) => {
                                                e.preventDefault();
                                                try {
                                                    const res = await api.post(`/roadmaps/${rm.roadmap_id}/self-assign`);
                                                    toast.success(res.data.message || 'Roadmap added to your journey!');
                                                } catch (err) {
                                                    // toast error handled by interceptor
                                                }
                                            }}
                                            className="btn-secondary"
                                            style={{
                                                padding: '8px 14px',
                                                fontSize: '0.8rem',
                                                borderRadius: '10px',
                                                marginLeft: '12px',
                                                whiteSpace: 'nowrap'
                                            }}
                                        >
                                            Add to Journey
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ResumeUpload;
