import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { groupsApi, expensesApi, balanceApi } from '../api';
import './GroupDetail.css';

function memberList(group, ownerName) {
  const list = [{ id: 'owner', name: ownerName || 'You' }];
  (group.participants || []).forEach((p) => list.push({ id: p._id, name: p.name, color: p.color }));
  return list;
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function GroupDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterParticipant, setFilterParticipant] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);
  const [editExpenseId, setEditExpenseId] = useState(null);
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [groupNameEdit, setGroupNameEdit] = useState('');
  const [expenseForm, setExpenseForm] = useState({
    amount: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    payerId: 'owner',
    splitMode: 'equal',
  });

  const load = useCallback(async () => {
    if (!id) return;
    setError('');
    try {
      const [g, bal] = await Promise.all([groupsApi.get(id), balanceApi.group(id)]);
      setGroup(g);
      setBalance(bal);
      setGroupNameEdit(g.name);
      const params = { groupId: id };
      if (search) params.search = search;
      if (filterParticipant) params.participant = filterParticipant;
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      const ex = await expensesApi.list(params);
      setExpenses(ex);
    } catch (e) {
      setError(e.message);
      if (e.message && e.message.includes('not found')) navigate('/');
    } finally {
      setLoading(false);
    }
  }, [id, search, filterParticipant, dateFrom, dateTo, navigate]);

  useEffect(() => { load(); }, [load]);

  const members = group ? memberList(group, user?.name) : [];

  const handleDeleteGroup = async () => {
    if (!confirm('Delete this group and all its expenses?')) return;
    try {
      await groupsApi.delete(id);
      navigate('/');
    } catch (e) {
      setError(e.message);
    }
  };

  const handleSaveGroup = async (e) => {
    e.preventDefault();
    try {
      await groupsApi.update(id, { name: groupNameEdit.trim() });
      setGroup((prev) => ({ ...prev, name: groupNameEdit.trim() }));
      setEditGroupOpen(false);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const openAddExpense = () => {
    setExpenseForm({
      amount: '',
      description: '',
      date: new Date().toISOString().slice(0, 10),
      payerId: members[0] ? members[0].id : 'owner',
      splitMode: 'equal',
    });
    setEditExpenseId(null);
    setAddExpenseOpen(true);
  };

  const openEditExpense = (ex) => {
    setExpenseForm({
      amount: String(ex.amount),
      description: ex.description || '',
      date: ex.date ? new Date(ex.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      payerId: ex.payerId || 'owner',
      splitMode: ex.splitMode || 'equal',
    });
    setEditExpenseId(ex._id);
    setAddExpenseOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    const amount = parseFloat(expenseForm.amount);
    if (!amount || amount <= 0) return;
    const payload = {
      groupId: id,
      amount,
      description: expenseForm.description.trim(),
      date: expenseForm.date,
      payerId: expenseForm.payerId,
      splitMode: expenseForm.splitMode,
    };
    try {
      if (editExpenseId) {
        await expensesApi.update(editExpenseId, payload);
      } else {
        await expensesApi.create(payload);
      }
      setAddExpenseOpen(false);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDeleteExpense = async (exId) => {
    if (!confirm('Delete this expense?')) return;
    try {
      await expensesApi.delete(exId);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const addParticipant = async () => {
    const name = window.prompt('Participant name');
    if (!name || !name.trim()) return;
    try {
      await groupsApi.addParticipant(id, { name: name.trim() });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const memberName = (memberId) => members.find((m) => m.id === memberId)?.name || memberId;

  if (loading || !group) {
    return <div className="group-detail-loading">Loading...</div>;
  }

  return (
    <div className="group-detail">
      <header className="group-detail-header">
        <div className="group-detail-title-row">
          <h1>{group.name}</h1>
          <div className="group-detail-actions">
            <button type="button" onClick={() => setEditGroupOpen(true)}>Edit name</button>
            <button type="button" className="btn-primary" onClick={openAddExpense}>Add expense</button>
            <button type="button" className="btn-danger" onClick={handleDeleteGroup}>Delete group</button>
          </div>
        </div>
        {error ? <div className="group-detail-error">{error}</div> : null}
      </header>

      {editGroupOpen ? (
        <div className="modal-overlay" onClick={() => setEditGroupOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Edit group name</h2>
            <form onSubmit={handleSaveGroup}>
              <label>
                Name
                <input value={groupNameEdit} onChange={(e) => setGroupNameEdit(e.target.value)} required />
              </label>
              <div className="modal-actions">
                <button type="button" onClick={() => setEditGroupOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {addExpenseOpen ? (
        <div className="modal-overlay" onClick={() => setAddExpenseOpen(false)}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
            <h2>{editExpenseId ? 'Edit expense' : 'Add expense'}</h2>
            <form onSubmit={handleSaveExpense}>
              <label>
                Amount (Rs)
                <input type="number" step="0.01" min="0.01" value={expenseForm.amount} onChange={(e) => setExpenseForm((f) => ({ ...f, amount: e.target.value }))} required />
              </label>
              <label>
                Description
                <input value={expenseForm.description} onChange={(e) => setExpenseForm((f) => ({ ...f, description: e.target.value }))} placeholder="e.g. Dinner" />
              </label>
              <label>
                Date
                <input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm((f) => ({ ...f, date: e.target.value }))} />
              </label>
              <label>
                Paid by
                <select value={expenseForm.payerId} onChange={(e) => setExpenseForm((f) => ({ ...f, payerId: e.target.value }))}>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
              <label>
                Split mode
                <select value={expenseForm.splitMode} onChange={(e) => setExpenseForm((f) => ({ ...f, splitMode: e.target.value }))}>
                  <option value="equal">Equal</option>
                  <option value="percentage">Percentage</option>
                  <option value="custom">Custom amount</option>
                </select>
              </label>
              <div className="modal-actions">
                <button type="button" onClick={() => setAddExpenseOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <section className="group-members">
        <h2>Members</h2>
        <ul>
          {members.map((m) => (
            <li key={m.id}>
              <span className="member-dot" style={{ background: m.color || '#6366f1' }} />
              {m.name}
            </li>
          ))}
        </ul>
        {members.length < 4 ? <button type="button" className="btn-secondary" onClick={addParticipant}>+ Add participant</button> : null}
      </section>

      {balance ? (
        <section className="balance-section">
          <h2>Balance summary</h2>
          <div className="balance-cards">
            <div className="card">
              <span className="card-label">Total spent (this group)</span>
              <span className="card-value">Rs {(balance.totalSpent || 0).toFixed(2)}</span>
            </div>
            <div className="card">
              <span className="card-label">Your balance</span>
              <span className={'card-value ' + ((balance.members && balance.members.find((m) => m.id === 'owner')?.balance || 0) < 0 ? 'negative' : 'positive')}>
                Rs {(balance.members && balance.members.find((m) => m.id === 'owner')?.balance || 0).toFixed(2)}
              </span>
            </div>
          </div>
          <table className="balance-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Net balance</th>
              </tr>
            </thead>
            <tbody>
              {(balance.members || []).map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td className={m.balance < 0 ? 'negative' : m.balance > 0 ? 'positive' : ''}>Rs {(m.balance || 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(balance.settlements || []).length > 0 ? (
            <div className="settlements">
              <h3>Settle up</h3>
              <ul>
                {balance.settlements.map((s, i) => (
                  <li key={i}>{memberName(s.from)} pays {memberName(s.to)} Rs {s.amount.toFixed(2)}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="expenses-section">
        <h2>Expenses</h2>
        <div className="expenses-filters">
          <input type="text" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="filter-search" />
          <select value={filterParticipant} onChange={(e) => setFilterParticipant(e.target.value)}>
            <option value="">All participants</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        {expenses.length === 0 ? (
          <p className="empty-state">No expenses yet. Add one to get started.</p>
        ) : (
          <ul className="expense-list">
            {expenses.map((ex) => (
              <li key={ex._id} className="expense-item">
                <div className="expense-main">
                  <span className="expense-amount">Rs {Number(ex.amount).toFixed(2)}</span>
                  <span className="expense-desc">{ex.description || 'No description'}</span>
                  <span className="expense-meta">{formatDate(ex.date)} - Paid by {memberName(ex.payerId)}</span>
                </div>
                <div className="expense-actions">
                  <button type="button" onClick={() => openEditExpense(ex)}>Edit</button>
                  <button type="button" className="btn-danger-inline" onClick={() => handleDeleteExpense(ex._id)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
