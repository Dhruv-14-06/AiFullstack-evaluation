import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { FiX, FiSave, FiAlertCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';

const RoadmapEditorModal = ({ roadmapId, onClose, onSuccess }) => {
    const [jsonText, setJsonText] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchRoadmap = async () => {
            if (!roadmapId || roadmapId === 'new') {
                const draft = {
                    title: "New Roadmap Title",
                    description: "A short description of the roadmap",
                    nodes: [
                        {
                            title: "Topic 1",
                            description: "Details for topic 1",
                            order_index: 0,
                            resources: { "links": [{ "title": "Docs", "url": "https://example.com" }] },
                            parent_id: null
                        }
                    ]
                };
                setJsonText(JSON.stringify(draft, null, 4));
                setLoading(false);
                return;
            }

            try {
                const res = await api.get(`/roadmaps/${roadmapId}`);

                // Flatten the nested nodes tree for the "nodes" array expected by creation/update endpoints
                const flatNodes = [];
                const flatten = (nodes, parentId = null) => {
                    nodes.forEach(n => {
                        flatNodes.push({
                            title: n.title,
                            description: n.description,
                            parent_id: n.parent_id,
                            resources: n.resources,
                            order_index: n.order_index
                        });
                        if (n.children && n.children.length > 0) {
                            flatten(n.children, n.id);
                        }
                    });
                };
                flatten(res.data.nodes || []);

                const exportData = {
                    title: res.data.title,
                    description: res.data.description,
                    nodes: flatNodes
                };

                setJsonText(JSON.stringify(exportData, null, 4));
            } catch (err) {
                console.error("Failed to load roadmap", err);
                toast.error("Failed to load roadmap data");
            } finally {
                setLoading(false);
            }
        };
        fetchRoadmap();
    }, [roadmapId]);

    const handleSave = async () => {
        setError('');
        let payload;

        // 1. Validate JSON
        try {
            payload = JSON.parse(jsonText);
        } catch (e) {
            setError('Invalid JSON format. Please fix syntax errors before saving.');
            return;
        }

        // 2. Validate basic structure
        if (!payload.title || !payload.nodes || !Array.isArray(payload.nodes)) {
            setError('JSON must include "title" (string) and "nodes" (array).');
            return;
        }

        // 3. Save to backend
        setSaving(true);
        try {
            if (roadmapId === 'new') {
                await api.post('/roadmaps', payload);
                toast.success('Roadmap created successfully!');
            } else {
                await api.put(`/roadmaps/${roadmapId}`, payload);
                toast.success('Roadmap updated successfully!');
            }
            onSuccess(); // triggers refresh in parent
            onClose();
        } catch (err) {
            console.error("Failed to save roadmap", err);
            // toast error is already handled by interceptor, so we just log
        } finally {
            setSaving(false);
        }
    };

    if (loading) return (
        <div className="modal-overlay">
            <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                <div className="spinner"></div>
                <p style={{ marginTop: '20px' }}>Loading roadmap data...</p>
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
                width: '100%', maxWidth: '900px', height: '90vh', display: 'flex', flexDirection: 'column',
                padding: '0', position: 'relative', overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.1)'
            }}>
                <div style={{ padding: '20px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: 0 }}>
                        {roadmapId === 'new' ? 'Create Roadmap via JSON' : `Edit Roadmap ID: ${roadmapId}`}
                    </h2>
                    <button onClick={onClose} style={{
                        background: 'none', border: 'none', color: 'var(--text-dim)', fontSize: '1.5rem', cursor: 'pointer'
                    }}><FiX /></button>
                </div>

                <div style={{ flex: 1, padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', overflow: 'hidden' }}>
                    {error && (
                        <div style={{
                            padding: '12px 16px', background: 'rgba(248, 113, 113, 0.1)',
                            border: '1px solid #f87171', borderRadius: '8px', color: '#f87171',
                            display: 'flex', alignItems: 'center', gap: '8px'
                        }}>
                            <FiAlertCircle /> {error}
                        </div>
                    )}

                    <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', margin: 0 }}>
                        Edit the raw JSON data below. Ensure parents match `parent_id` indexes if editing relationships. (Top-level nodes have `parent_id: null`).
                    </p>

                    <textarea
                        value={jsonText}
                        onChange={(e) => setJsonText(e.target.value)}
                        style={{
                            flex: 1,
                            width: '100%',
                            padding: '16px',
                            background: 'rgba(0,0,0,0.3)',
                            border: '1px solid var(--card-border)',
                            borderRadius: '8px',
                            color: 'var(--text-main)',
                            fontFamily: 'monospace',
                            fontSize: '0.9rem',
                            resize: 'none',
                            outline: 'none',
                            lineHeight: '1.5'
                        }}
                        spellCheck="false"
                    />
                </div>

                <div style={{ padding: '20px', borderTop: '1px solid var(--card-border)', display: 'flex', justifyContent: 'flex-end', gap: '16px' }}>
                    <button
                        onClick={onClose}
                        className="btn-secondary"
                        disabled={saving}
                        style={{ padding: '10px 24px', fontSize: '1rem' }}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="btn-primary"
                        disabled={saving || !jsonText.trim()}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', fontSize: '1rem' }}
                    >
                        <FiSave /> {saving ? 'Saving...' : 'Save Configuration'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RoadmapEditorModal;
