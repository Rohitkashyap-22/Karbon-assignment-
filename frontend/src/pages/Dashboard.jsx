import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { groupsApi, balanceApi } from '../api';
import './Dashboard.css';

export default function Dashboard() {
  const [groups, setGroups] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [g, s] = await Promise.all([groupsApi.list(), balanceApi.summary()]);
      setGroups(g);
      setSummary(s);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setError('');
    try {
      await groupsApi.create({ name: newName.trim() });
      setNewName('');
      setCreateOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="dashboard-loading">Loading...</div>;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>New group</button>
      </div>

      {summary && (
        <div className="summary-cards">
          <div className="card">
            <span className="card-label">Total spent</span>
            <span className="card-value">Rs {summary.totalSpent.toFixed(2)}</span>
          </div>
          <div className="card owed">
            <span className="card-label">You owe</span>
            <span className="card-value">Rs {summary.totalOwed.toFixed(2)}</span>
          </div>
          <div className="card owed-to-you">
            <span className="card-label">Owed to you</span>
            <span className="card-value">Rs {summary.totalOwedToYou.toFixed(2)}</span>
          </div>
        </div>
      )}

      {error && <div className="dashboard-error">{error}</div>}

      {createOpen && (
        <div className="modal-overlay" onClick={() => setCreateOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>New group</h2>
            <form onSubmit={handleCreate}>
              <label>
                Group name
                <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Roommates" required />
              </label>
              <div className="modal-actions">
                <button type="button" onClick={() => setCreateOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <section className="groups-section">
        <h2>Your groups</h2>
        {groups.length === 0 ? (
          <p className="empty-state">No groups yet. Create one to start splitting expenses.</p>
        ) : (
          <div className="groups-grid">
            {groups.map((g) => (
              <Link key={g._id} to={'/group/' + g._id} className="group-card">
                <div className="group-card-name">{g.name}</div>
                <div className="group-card-meta">
                  {1 + (g.participants?.length || 0)} member(s)
                  {summary?.byGroup?.find(b => String(b.groupId) === String(g._id)) && (
                    <span className="group-balance">
                      Balance: Rs {(summary.byGroup.find(b => String(b.groupId) === String(g._id)).yourBalance || 0).toFixed(2)}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
