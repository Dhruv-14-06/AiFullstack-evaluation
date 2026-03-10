import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { FiUsers, FiTrendingUp, FiActivity, FiZap, FiPlusCircle, FiUserPlus, FiTrash2, FiRefreshCw, FiEye, FiEyeOff, FiUserMinus } from 'react-icons/fi';
import RoadmapEditorModal from '../components/RoadmapEditorModal';

const AdminDashboard = () => {
    const [activeView, setActiveView] = useState('tracking'); // 'tracking', 'generation', 'roadmaps', 'assignment'
    const [analytics, setAnalytics] = useState([]);
    const [roadmaps, setRoadmaps] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [generativePrompt, setGenerativePrompt] = useState('');
    const [generating, setGenerating] = useState(false);
    const [showInactive, setShowInactive] = useState(false);

    // Editor State
    const [editingRoadmapId, setEditingRoadmapId] = useState(null);

    // Assignment state
    const [selectedUser, setSelectedUser] = useState('');
    const [selectedRoadmap, setSelectedRoadmap] = useState('');
    const [assigning, setAssigning] = useState(false);

    // Unassignment state
    const [selectedUserForUnassign, setSelectedUserForUnassign] = useState('');
    const [userAssignments, setUserAssignments] = useState([]);
    const [selectedRoadmapsToUnassign, setSelectedRoadmapsToUnassign] = useState([]);
    const [unassigning, setUnassigning] = useState(false);

    useEffect(() => {

        const fetchData = async () => {
            try {
                const [analyticsRes, roadmapsRes, usersRes] = await Promise.all([
                    api.get('/admin/analytics'),
                    api.get(`/roadmaps?include_inactive=${showInactive}`),
                    api.get('/admin/users')
                ]);
                setAnalytics(analyticsRes.data);
                setRoadmaps(roadmapsRes.data);
                setUsers(usersRes.data);
            } catch (err) {
                console.error("Failed to fetch admin data", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [showInactive]);

    const handleToggleActive = async (id, currentStatus) => {
        if (!window.confirm(`Are you sure you want to ${currentStatus ? 'deactivate' : 'activate'} this roadmap?`)) return;
        try {
            await api.delete(`/roadmaps/${id}`);
            // Refresh list
            const res = await api.get(`/roadmaps?include_inactive=${showInactive}`);
            setRoadmaps(res.data);
        } catch (err) {
            alert(err.response?.data?.detail || "Failed to toggle roadmap status");
        }
    };

    const handleAssignRoadmap = async (e) => {
        e.preventDefault();
        if (!selectedUser || !selectedRoadmap || assigning) return;

        setAssigning(true);
        try {
            await api.post(`/roadmaps/${selectedRoadmap}/assign`, {
                user_ids: [parseInt(selectedUser)]
            });
            alert("Roadmap successfully assigned!");
            setSelectedUser('');
            setSelectedRoadmap('');

            // Refresh analytics
            const analyticsRes = await api.get('/admin/analytics');
            setAnalytics(analyticsRes.data);
            setActiveView('tracking');
        } catch (err) {
            console.error("Assignment failed", err);
            alert(err.response?.data?.detail || "Failed to assign roadmap.");
        } finally {
            setAssigning(false);
        }
    };

    const handleGenerateRoadmap = async (e) => {
        e.preventDefault();
        if (!generativePrompt.trim() || generating) return;

        setGenerating(true);
        try {
            const res = await api.post('/admin/roadmaps/generate', { prompt: generativePrompt });
            alert(`Successfully generated roadmap: ${res.data.title}`);
            setGenerativePrompt('');
            // Refresh roadmaps list
            const roadmapsRes = await api.get('/roadmaps');
            setRoadmaps(roadmapsRes.data);
            setActiveView('roadmaps');
        } catch (err) {
            console.error("Generation failed", err);
            alert("Failed to generate roadmap via AI.");
        } finally {
            setGenerating(false);
        }
    };

    useEffect(() => {
        if (!selectedUserForUnassign) {
            setUserAssignments([]);
            return;
        }

        const fetchUserAssignments = async () => {
            try {
                const res = await api.get(`/admin/users/${selectedUserForUnassign}/roadmaps`);
                setUserAssignments(res.data);
                setSelectedRoadmapsToUnassign([]);
            } catch (err) {
                console.error("Failed to fetch user roadmaps", err);
            }
        };
        fetchUserAssignments();
    }, [selectedUserForUnassign]);

    const handleUnassign = async () => {
        if (!selectedUserForUnassign || selectedRoadmapsToUnassign.length === 0 || unassigning) return;

        if (!window.confirm(`Are you sure you want to remove ${selectedRoadmapsToUnassign.length} assignment(s)?`)) return;

        setUnassigning(true);
        try {
            await api.post(`/admin/users/${selectedUserForUnassign}/unassign`, {
                roadmap_ids: selectedRoadmapsToUnassign
            });
            alert("Assignments successfully removed!");

            // Refresh list
            const res = await api.get(`/admin/users/${selectedUserForUnassign}/roadmaps`);
            setUserAssignments(res.data);
            setSelectedRoadmapsToUnassign([]);

            // Refresh analytics
            const analyticsRes = await api.get('/admin/analytics');
            setAnalytics(analyticsRes.data);
        } catch (err) {
            console.error("Unassignment failed", err);
            alert("Failed to remove assignments.");
        } finally {
            setUnassigning(false);
        }
    };

    const toggleRoadmapSelection = (id) => {
        if (selectedRoadmapsToUnassign.includes(id)) {
            setSelectedRoadmapsToUnassign(selectedRoadmapsToUnassign.filter(item => item !== id));
        } else {
            setSelectedRoadmapsToUnassign([...selectedRoadmapsToUnassign, id]);
        }
    };

    if (loading) return <div className="fade-in">Loading admin data...</div>;

    const navItems = [
        { id: 'tracking', label: 'Users Tracking', icon: <FiUsers /> },
        { id: 'roadmaps', label: 'Active Roadmaps', icon: <FiActivity /> },
        { id: 'generation', label: 'Roadmap Generation', icon: <FiPlusCircle /> },
        { id: 'assignment', label: 'Assign Roadmaps', icon: <FiUserPlus /> },
        { id: 'unassignment', label: 'Unassign Roadmaps', icon: <FiUserMinus /> },
    ];

    return (
        <div className="fade-in">
            {/* Admin Navbar */}
            <nav className="glass-card" style={{
                display: 'flex',
                gap: '8px',
                padding: '8px',
                marginBottom: '32px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.05)',
                borderRadius: '16px'
            }}>
                {navItems.map(item => (
                    <button
                        key={item.id}
                        onClick={() => setActiveView(item.id)}
                        style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '10px',
                            padding: '12px 20px',
                            borderRadius: '12px',
                            background: activeView === item.id ? 'var(--accent)' : 'transparent',
                            color: activeView === item.id ? 'white' : 'var(--text-dim)',
                            border: 'none',
                            fontWeight: 600,
                            transition: 'all 0.2s ease',
                            cursor: 'pointer'
                        }}
                    >
                        {item.icon}
                        {item.label}
                    </button>
                ))}
            </nav>

            <header style={{ marginBottom: '32px' }}>
                <h2 style={{ fontSize: '1.8rem', fontWeight: 800 }}>
                    {navItems.find(i => i.id === activeView).label}
                </h2>
            </header>

            {/* Views */}
            {activeView === 'tracking' && (
                <div className="fade-in">
                    {/* Stats row */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '40px' }}>
                        <div className="glass-card" style={{ padding: '24px' }}>
                            <div style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: '8px' }}>Total Learners</div>
                            <div style={{ fontSize: '2rem', fontWeight: 800, display: 'flex', alignItems: 'center' }}>
                                <FiUsers style={{ marginRight: '12px', color: 'var(--secondary)' }} /> {new Set(analytics.map(a => a.user_id)).size}
                            </div>
                        </div>
                        <div className="glass-card" style={{ padding: '24px' }}>
                            <div style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: '8px' }}>Avg. Completion</div>
                            <div style={{ fontSize: '2rem', fontWeight: 800, display: 'flex', alignItems: 'center' }}>
                                <FiTrendingUp style={{ marginRight: '12px', color: 'var(--success)' }} />
                                {analytics.length > 0 ? Math.round(analytics.reduce((acc, curr) => acc + curr.progress_percent, 0) / analytics.length) : 0}%
                            </div>
                        </div>
                        <div className="glass-card" style={{ padding: '24px' }}>
                            <div style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: '8px' }}>Active Assignments</div>
                            <div style={{ fontSize: '2rem', fontWeight: 800, display: 'flex', alignItems: 'center' }}>
                                <FiActivity style={{ marginRight: '12px', color: 'var(--accent)' }} /> {analytics.length}
                            </div>
                        </div>
                        <div className="glass-card" style={{ padding: '24px' }}>
                            <div style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: '8px' }}>Active Roadmaps</div>
                            <div style={{ fontSize: '2rem', fontWeight: 800, display: 'flex', alignItems: 'center' }}>
                                <FiZap style={{ marginRight: '12px', color: 'var(--primary)' }} /> {roadmaps.length}
                            </div>
                        </div>
                    </div>

                    <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
                        <div style={{ padding: '24px', borderBottom: '1px solid var(--card-border)' }}>
                            <h3 style={{ fontWeight: 700 }}>Employee Progress</h3>
                        </div>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--card-border)' }}>
                                    <th style={{ padding: '16px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Employee</th>
                                    <th style={{ padding: '16px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Roadmap</th>
                                    <th style={{ padding: '16px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Progress</th>
                                    <th style={{ padding: '16px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Last Active</th>
                                </tr>
                            </thead>
                            <tbody>
                                {analytics.map((a, i) => (
                                    <tr key={i} style={{ borderBottom: '1px solid var(--card-border)' }}>
                                        <td style={{ padding: '16px 24px' }}>
                                            <div style={{ fontWeight: 600 }}>{a.full_name}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{a.email}</div>
                                        </td>
                                        <td style={{ padding: '16px 24px' }}>{a.roadmap_title}</td>
                                        <td style={{ padding: '16px 24px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{ flex: 1, minWidth: '60px', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px' }}>
                                                    <div style={{ width: `${a.progress_percent}%`, height: '100%', background: 'var(--success)', borderRadius: '3px' }} />
                                                </div>
                                                <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{a.progress_percent}%</span>
                                            </div>
                                        </td>
                                        <td style={{ padding: '16px 24px', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
                                            {a.last_active ? new Date(a.last_active).toLocaleString() : 'Never'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeView === 'roadmaps' && (
                <div className="fade-in glass-card" style={{ padding: '0', overflow: 'hidden' }}>
                    <div style={{ padding: '24px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ fontWeight: 700, margin: 0 }}>Curated Learning Paths</h3>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <button
                                onClick={() => setShowInactive(!showInactive)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '8px 16px',
                                    fontSize: '0.9rem',
                                    background: showInactive ? 'rgba(255,255,255,0.1)' : 'transparent',
                                    border: '1px solid var(--card-border)',
                                    color: showInactive ? 'white' : 'var(--text-dim)',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                {showInactive ? <FiEye /> : <FiEyeOff />}
                                {showInactive ? 'Showing All' : 'Show Inactive'}
                            </button>
                            <button
                                className="btn-primary"
                                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', fontSize: '0.9rem' }}
                                onClick={() => setEditingRoadmapId('new')}
                            >
                                <FiPlusCircle /> Create JSON Roadmap
                            </button>
                        </div>
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--card-border)' }}>
                                <th style={{ padding: '16px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Title</th>
                                <th style={{ padding: '16px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Nodes</th>
                                <th style={{ padding: '16px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Enrolled</th>
                                <th style={{ padding: '16px 24px', color: 'var(--text-dim)', fontWeight: 600 }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {roadmaps.map((r, i) => {
                                const enrolledCount = analytics.filter(a => a.roadmap_id === r.id).length;
                                return (
                                    <tr key={r.id} style={{ borderBottom: '1px solid var(--card-border)' }}>
                                        <td style={{ padding: '16px 24px' }}>
                                            <div style={{ fontWeight: 600, color: r.is_active ? 'white' : 'var(--text-dim)' }}>{r.title}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                                                ID: {r.id} {!r.is_active && <span style={{ color: '#ef4444', marginLeft: '8px' }}>[INACTIVE]</span>}
                                            </div>
                                        </td>
                                        <td style={{ padding: '16px 24px', color: r.is_active ? 'white' : 'var(--text-dim)' }}>{r.nodes?.length || r.node_count || 0} Topics</td>
                                        <td style={{ padding: '16px 24px', color: r.is_active ? 'white' : 'var(--text-dim)' }}>{enrolledCount} Users</td>
                                        <td style={{ padding: '16px 24px' }}>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button
                                                    className="btn-secondary"
                                                    style={{ padding: '4px 12px', fontSize: '0.8rem', opacity: r.is_active ? 1 : 0.5 }}
                                                    onClick={() => setEditingRoadmapId(r.id)}
                                                >
                                                    Edit Context
                                                </button>
                                                <button
                                                    onClick={() => handleToggleActive(r.id, r.is_active)}
                                                    style={{
                                                        padding: '4px 12px',
                                                        fontSize: '0.8rem',
                                                        background: 'transparent',
                                                        border: '1px solid var(--card-border)',
                                                        borderRadius: '8px',
                                                        color: r.is_active ? '#ef4444' : '#22c55e',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '6px'
                                                    }}
                                                >
                                                    {r.is_active ? <FiTrash2 /> : <FiRefreshCw />}
                                                    {r.is_active ? 'Deactivate' : 'Activate'}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {activeView === 'generation' && (
                <div className="fade-in" style={{ maxWidth: '600px', margin: '0 auto' }}>
                    <div className="glass-card" style={{ padding: '32px' }}>
                        <h4 style={{ marginBottom: '16px', fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center' }}>
                            <FiPlusCircle style={{ marginRight: '10px', color: 'var(--primary)' }} /> AI Roadmap Architect
                        </h4>
                        <p style={{ color: 'var(--text-dim)', marginBottom: '24px' }}>
                            Describe the job role, technology stack, or specific project requirements.
                            SkillNexus AI will generate a complete learning hierarchy including resources.
                        </p>
                        <form onSubmit={handleGenerateRoadmap}>
                            <textarea
                                className="input-field"
                                placeholder="Describe the learning path... (e.g., DevOps Engineer specializing in Kubernetes and AWS)"
                                rows="6"
                                style={{ resize: 'none', marginBottom: '20px', padding: '16px' }}
                                value={generativePrompt}
                                onChange={(e) => setGenerativePrompt(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="btn-primary"
                                style={{ width: '100%', padding: '16px', fontSize: '1rem' }}
                                disabled={generating || !generativePrompt.trim()}
                            >
                                {generating ? 'AI is thinking...' : 'Generate Advanced Roadmap'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
            {activeView === 'assignment' && (
                <div className="fade-in" style={{ maxWidth: '600px', margin: '0 auto' }}>
                    <div className="glass-card" style={{ padding: '32px' }}>
                        <h4 style={{ marginBottom: '16px', fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center' }}>
                            <FiUserPlus style={{ marginRight: '10px', color: 'var(--primary)' }} /> Manual Roadmap Assignment
                        </h4>
                        <p style={{ color: 'var(--text-dim)', marginBottom: '32px' }}>
                            Select a user and choose the curated learning path you wish to assign to them.
                        </p>

                        <form onSubmit={handleAssignRoadmap}>
                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-dim)' }}>Target Learner</label>
                                <select
                                    className="input-field"
                                    value={selectedUser}
                                    onChange={(e) => setSelectedUser(e.target.value)}
                                    required
                                    style={{ width: '100%', padding: '12px' }}
                                >
                                    <option value="">-- Choose User --</option>
                                    {users.filter(u => u.role === 'learner').map(u => (
                                        <option key={u.id} value={u.id}>
                                            {u.full_name} ({u.email})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div style={{ marginBottom: '32px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-dim)' }}>Assign Learning Path</label>
                                <select
                                    className="input-field"
                                    value={selectedRoadmap}
                                    onChange={(e) => setSelectedRoadmap(e.target.value)}
                                    required
                                    style={{ width: '100%', padding: '12px' }}
                                >
                                    <option value="">-- Choose Roadmap --</option>
                                    {roadmaps.map(r => (
                                        <option key={r.id} value={r.id}>{r.title}</option>
                                    ))}
                                </select>
                            </div>

                            <button
                                type="submit"
                                className="btn-primary"
                                style={{ width: '100%', padding: '16px', fontSize: '1rem' }}
                                disabled={assigning || !selectedUser || !selectedRoadmap}
                            >
                                {assigning ? 'Assigning...' : 'Assign Roadmap Now'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {activeView === 'unassignment' && (
                <div className="fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
                    <div className="glass-card" style={{ padding: '32px' }}>
                        <h4 style={{ marginBottom: '16px', fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center' }}>
                            <FiUserMinus style={{ marginRight: '10px', color: '#ef4444' }} /> Revoke Roadmap Assignments
                        </h4>
                        <p style={{ color: 'var(--text-dim)', marginBottom: '32px' }}>
                            Select a user to view their active roadmaps and remove any assignments.
                        </p>

                        <div style={{ marginBottom: '32px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-dim)' }}>Target Learner</label>
                            <select
                                className="input-field"
                                value={selectedUserForUnassign}
                                onChange={(e) => setSelectedUserForUnassign(e.target.value)}
                                style={{ width: '100%', padding: '12px' }}
                            >
                                <option value="">-- Choose User --</option>
                                {users.filter(u => u.role === 'learner').map(u => (
                                    <option key={u.id} value={u.id}>
                                        {u.full_name} ({u.email})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {selectedUserForUnassign && (
                            <div className="fade-in">
                                <h5 style={{ marginBottom: '16px', fontWeight: 600 }}>Active Assignments ({userAssignments.length})</h5>

                                {userAssignments.length === 0 ? (
                                    <p style={{ color: 'var(--text-dim)', textAlign: 'center', padding: '20px' }}>No active roadmaps assigned to this user.</p>
                                ) : (
                                    <>
                                        <div style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(1, 1fr)',
                                            gap: '12px',
                                            maxHeight: '400px',
                                            overflowY: 'auto',
                                            paddingRight: '8px',
                                            marginBottom: '24px'
                                        }}>
                                            {userAssignments.map(rm => (
                                                <div
                                                    key={rm.id}
                                                    onClick={() => toggleRoadmapSelection(rm.id)}
                                                    style={{
                                                        padding: '16px',
                                                        background: selectedRoadmapsToUnassign.includes(rm.id) ? 'rgba(239, 68, 68, 0.1)' : 'rgba(255,255,255,0.03)',
                                                        border: `1px solid ${selectedRoadmapsToUnassign.includes(rm.id) ? '#ef4444' : 'var(--card-border)'}`,
                                                        borderRadius: '12px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '12px',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.2s ease'
                                                    }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedRoadmapsToUnassign.includes(rm.id)}
                                                        onChange={() => { }} // Handled by div onClick
                                                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                                    />
                                                    <div style={{ flex: 1 }}>
                                                        <div style={{ fontWeight: 600 }}>{rm.title}</div>
                                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '2px' }}>{rm.description?.substring(0, 100)}...</div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <button
                                            onClick={handleUnassign}
                                            className="btn-primary"
                                            style={{
                                                width: '100%',
                                                padding: '16px',
                                                fontSize: '1rem',
                                                background: selectedRoadmapsToUnassign.length > 0 ? '#ef4444' : 'var(--text-dim)',
                                                border: 'none',
                                                opacity: selectedRoadmapsToUnassign.length > 0 ? 1 : 0.5
                                            }}
                                            disabled={unassigning || selectedRoadmapsToUnassign.length === 0}
                                        >
                                            {unassigning ? 'Removing...' : `Remove ${selectedRoadmapsToUnassign.length} Selected Assignment(s)`}
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {editingRoadmapId && (
                <RoadmapEditorModal
                    roadmapId={editingRoadmapId}
                    onClose={() => setEditingRoadmapId(null)}
                    onSuccess={async () => {
                        const roadmapsRes = await api.get('/roadmaps');
                        setRoadmaps(roadmapsRes.data);
                    }}
                />
            )}
        </div>
    );
};

export default AdminDashboard;
