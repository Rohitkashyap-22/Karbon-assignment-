export function round2(n) {
  return Math.round(n * 100) / 100;
}

export function computeBalances(expenses, memberIds) {
  const net = {};
  memberIds.forEach(function(id) { net[id] = 0; });
  for (let i = 0; i < expenses.length; i++) {
    const ex = expenses[i];
    net[ex.payerId] = round2((net[ex.payerId] || 0) + ex.amount);
    const splits = ex.splits || [];
    for (let j = 0; j < splits.length; j++) {
      const s = splits[j];
      net[s.memberId] = round2((net[s.memberId] || 0) - s.value);
    }
  }
  return net;
}

export function minimalSettlements(netBalances) {
  const debts = [];
  const credits = [];
  for (const id of Object.keys(netBalances)) {
    const balance = netBalances[id];
    if (balance > 0) credits.push({ id: id, amount: round2(balance) });
    else if (balance < 0) debts.push({ id: id, amount: round2(-balance) });
  }
  const suggestions = [];
  let i = 0;
  let j = 0;
  while (i < debts.length && j < credits.length) {
    const d = debts[i];
    const c = credits[j];
    const pay = round2(Math.min(d.amount, c.amount));
    if (pay <= 0) break;
    suggestions.push({ from: d.id, to: c.id, amount: pay });
    d.amount = round2(d.amount - pay);
    c.amount = round2(c.amount - pay);
    if (d.amount <= 0) i++;
    if (c.amount <= 0) j++;
  }
  return suggestions;
}
