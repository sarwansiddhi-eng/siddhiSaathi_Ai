// One-off migration for data created before approvalStatus existed:
//   node scripts/migrateMemoryApproval.js
// Memories that were aiApproved:true become approvalStatus:"approved".
import dotenv from 'dotenv';
import mongoose from 'mongoose';
dotenv.config();
import Memory from '../models/Memory.js';

await mongoose.connect(process.env.MONGO_URI);
const r = await Memory.updateMany(
  { aiApproved: true, approvalStatus: { $in: [null, 'pending'] } },
  { $set: { approvalStatus: 'approved' } }
);
console.log(`Updated ${r.modifiedCount} memories.`);
await mongoose.disconnect();
