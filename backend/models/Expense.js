import mongoose from 'mongoose';

const splitSchema = new mongoose.Schema({
  memberId: { type: String, required: true },
  value: { type: Number, required: true },
}, { _id: false });

const expenseSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  amount: { type: Number, required: true, min: 0.01 },
  description: { type: String, default: '' },
  date: { type: Date, default: Date.now },
  payerId: { type: String, required: true },
  splitMode: { type: String, enum: ['equal', 'custom', 'percentage'], default: 'equal' },
  splits: [splitSchema],
}, { timestamps: true });

export default mongoose.model('Expense', expenseSchema);
