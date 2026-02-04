import express from 'express';
import Group from '../models/Group.js';
import Expense from '../models/Expense.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const groups = await Group.find({ ownerId: req.user._id }).sort({ updatedAt: -1 });
    res.json(groups);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, participants } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Group name required' });
    const list = Array.isArray(participants) ? participants.slice(0, 3) : [];
    const group = await Group.create({
      name: name.trim(),
      ownerId: req.user._id,
      participants: list.map(p => ({ name: p.name || 'Participant', color: p.color || '#6366f1', avatar: p.avatar || null })),
    });
    res.status(201).json(group);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!group) return res.status(404).json({ error: 'Group not found' });
    res.json(group);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (req.body.name !== undefined) group.name = req.body.name.trim();
    if (Array.isArray(req.body.participants)) {
      group.participants = req.body.participants.slice(0, 3).map(p =>
        ({ name: p.name || 'Participant', color: p.color || '#6366f1', avatar: p.avatar || null })
      );
    }
    await group.save();
    res.json(group);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!group) return res.status(404).json({ error: 'Group not found' });
    await Expense.deleteMany({ groupId: group._id });
    await Group.deleteOne({ _id: group._id });
    res.json({ deleted: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/:id/participants', async (req, res) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (group.participants.length >= 3) return res.status(400).json({ error: 'Max 3 participants allowed' });
    const { name, color, avatar } = req.body;
    group.participants.push({ name: name || 'Participant', color: color || '#6366f1', avatar: avatar || null });
    await group.save();
    res.json(group);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:id/participants/:pid', async (req, res) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!group) return res.status(404).json({ error: 'Group not found' });
    const p = group.participants.id(req.params.pid);
    if (!p) return res.status(404).json({ error: 'Participant not found' });
    if (req.body.name !== undefined) p.name = req.body.name;
    if (req.body.color !== undefined) p.color = req.body.color;
    if (req.body.avatar !== undefined) p.avatar = req.body.avatar;
    await group.save();
    res.json(group);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id/participants/:pid', async (req, res) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!group) return res.status(404).json({ error: 'Group not found' });
    const pid = req.params.pid;
    const hasExpenses = await Expense.exists({
      groupId: group._id,
      $or: [{ payerId: pid }, { 'splits.memberId': pid }],
    });
    if (hasExpenses) {
      return res.status(400).json({
        error: 'Participant has linked expenses. Remove or reassign expenses first.',
      });
    }
    group.participants.pull(pid);
    await group.save();
    res.json(group);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
