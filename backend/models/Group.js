import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  color: { type: String, default: '#6366f1' },
  avatar: { type: String, default: null },
}, { _id: true });

const groupSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participants: {
    type: [participantSchema],
    validate: [function(v) { return v.length <= 3; }, 'Max 3 participants (plus primary user)'],
    default: [],
  },
}, { timestamps: true });

export default mongoose.model('Group', groupSchema);
