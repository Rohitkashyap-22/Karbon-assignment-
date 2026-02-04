import express from 'express';
import Group from '../models/Group.js';
import Expense from '../models/Expense.js';
import User from '../models/User.js';
import { computeBalances, minimalSettlements } from '../lib/balanceEngine.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();
router.use(authMiddleware);

function getMemberIds(group, ownerName) {
  const ids = [{ id: 'owner', name: ownerName || 'You' }];
  group.participants.forEach(p => ids.push({ id: p._id.toString(), name: p.name }));
  return ids;
}

router.get('/group/:groupId', async (req, res) => {
  try {
    const group = await Group.findOne({ _id: req.params.groupId, ownerId: req.user._id });
    if (!group) return res.status(404).json({ error: 'Group not found' });
    const expenses = await Expense.find({ groupId: group._id }).lean();
    const memberIds = ['owner', ...group.participants.map(p => p._id.toString())];
    const net = computeBalances(expenses, memberIds);
    const suggestions = minimalSettlements(net);
    const memberNames = getMemberIds(group, req.user.name);
    const netWithNames = memberNames.map(m => ({ ...m, balance: net[m.id] || 0 }));
    res.json({
      groupId: group._id,
      groupName: group.name,
      members: netWithNames,
      settlements: suggestions,
      totalSpent: expenses.reduce((a, e) => a + e.amount, 0),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/summary', async (req, res) => {
  try {
    const groups = await Group.find({ ownerId: req.user._id });
    let totalSpent = 0;
    let totalOwed = 0;
    let totalOwedToYou = 0;
    const byGroup = [];

    for (const group of groups) {
      const expenses = await Expense.find({ groupId: group._id }).lean();
      const memberIds = ['owner', ...group.participants.map(p => p._id.toString())];
      const net = computeBalances(expenses, memberIds);
      const myBalance = net['owner'] || 0;
      totalSpent += expenses.reduce((a, e) => a + e.amount, 0);
      if (myBalance < 0) totalOwed += -myBalance;
      if (myBalance > 0) totalOwedToYou += myBalance;
      byGroup.push({
        groupId: group._id,
        groupName: group.name,
        yourBalance: myBalance,
        totalInGroup: expenses.reduce((a, e) => a + e.amount, 0),
      });
    }

    res.json({
      totalSpent: Math.round(totalSpent * 100) / 100,
      totalOwed: Math.round(totalOwed * 100) / 100,
      totalOwedToYou: Math.round(totalOwedToYou * 100) / 100,
      byGroup,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
