import express from 'express';
import mongoose from 'mongoose';
import Group from '../models/Group.js';
import Expense from '../models/Expense.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();
router.use(authMiddleware);

function getMemberIds(group) {
  const ids = ['owner'];
  group.participants.forEach(p => ids.push(p._id.toString()));
  return ids;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function buildSplits(amount, splitMode, splits, memberIds) {
  const total = amount;
  if (splitMode === 'equal') {
    const share = round2(total / memberIds.length);
    const remainder = round2(total - share * memberIds.length);
    return memberIds.map((id, i) => ({
      memberId: id,
      value: i === 0 ? round2(share + remainder) : share,
    }));
  }
  if (splitMode === 'percentage') {
    const sum = splits.reduce((a, s) => a + (s.value || 0), 0);
    const scale = sum > 0 ? 100 / sum : 100 / memberIds.length;
    return (splits.length ? splits : memberIds.map(() => ({ value: 100 / memberIds.length }))).slice(0, memberIds.length).map((s, i) => ({
      memberId: memberIds[i] || memberIds[0],
      value: round2((total * (s.value || 0) * scale) / 100),
    }));
  }
  if (splitMode === 'custom') {
    const customAmounts = (splits || []).slice(0, memberIds.length).map(s => round2(Number(s.value) || 0));
    let sum = customAmounts.reduce((a, b) => a + b, 0);
    const diff = round2(total - sum);
    if (diff !== 0 && customAmounts.length) {
      customAmounts[0] = round2(customAmounts[0] + diff);
    }
    return memberIds.map((id, i) => ({ memberId: id, value: customAmounts[i] ?? 0 }));
  }
  return memberIds.map(id => ({ memberId: id, value: round2(total / memberIds.length) }));
}

router.get('/', async (req, res) => {
  try {
    const { groupId, search, participant, dateFrom, dateTo, minAmount, maxAmount } = req.query;
    const filter = {};
    const groupIds = await Group.find({ ownerId: req.user._id }).distinct('_id');
    filter.groupId = groupId ? new mongoose.Types.ObjectId(groupId) : { $in: groupIds };
    if (search && search.trim()) filter.description = new RegExp(search.trim(), 'i');
    if (participant) filter.$or = [{ payerId: participant }, { 'splits.memberId': participant }];
    if (dateFrom || dateTo) {
      filter.date = {};
      if (dateFrom) filter.date.$gte = new Date(dateFrom);
      if (dateTo) filter.date.$lte = new Date(dateTo);
    }
    if (minAmount != null || maxAmount != null) {
      filter.amount = {};
      if (minAmount != null) filter.amount.$gte = Number(minAmount);
      if (maxAmount != null) filter.amount.$lte = Number(maxAmount);
    }
    const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 }).lean();
    res.json(expenses);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { groupId, amount, description, date, payerId, splitMode, splits } = req.body;
    const group = await Group.findOne({ _id: groupId, ownerId: req.user._id });
    if (!group) return res.status(404).json({ error: 'Group not found' });
    const memberIds = getMemberIds(group);
    if (!memberIds.includes(payerId)) return res.status(400).json({ error: 'Invalid payer' });
    const mode = ['equal', 'custom', 'percentage'].includes(splitMode) ? splitMode : 'equal';
    const finalSplits = buildSplits(Number(amount) || 0, mode, splits || [], memberIds);
    const expense = await Expense.create({
      groupId: group._id,
      amount: Number(amount) || 0,
      description: description || '',
      date: date ? new Date(date) : new Date(),
      payerId,
      splitMode: mode,
      splits: finalSplits,
    });
    res.status(201).json(expense);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const groupIds = await Group.find({ ownerId: req.user._id }).distinct('_id');
    const expense = await Expense.findOne({ _id: req.params.id, groupId: { $in: groupIds } });
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    res.json(expense);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const groupIds = await Group.find({ ownerId: req.user._id }).distinct('_id');
    const expense = await Expense.findOne({ _id: req.params.id, groupId: { $in: groupIds } });
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    const group = await Group.findById(expense.groupId);
    const memberIds = getMemberIds(group);
    const amount = req.body.amount !== undefined ? Number(req.body.amount) : expense.amount;
    if (req.body.description !== undefined) expense.description = req.body.description;
    if (req.body.date !== undefined) expense.date = new Date(req.body.date);
    if (req.body.payerId !== undefined && memberIds.includes(req.body.payerId)) expense.payerId = req.body.payerId;
    if (req.body.splitMode !== undefined) expense.splitMode = req.body.splitMode;
    expense.amount = amount;
    expense.splits = buildSplits(amount, expense.splitMode, req.body.splits || expense.splits, memberIds);
    await expense.save();
    res.json(expense);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const groupIds = await Group.find({ ownerId: req.user._id }).distinct('_id');
    const expense = await Expense.findOne({ _id: req.params.id, groupId: { $in: groupIds } });
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    await Expense.deleteOne({ _id: expense._id });
    res.json({ deleted: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
