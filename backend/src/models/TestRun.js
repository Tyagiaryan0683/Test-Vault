import mongoose from 'mongoose';
import softDeletePlugin from './plugins/softDelete.js';
import toJSONPlugin from './plugins/toJSON.js';
import { RUN_STATUS } from '../utils/constants.js';

const testRunSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    description: { type: String, default: '' },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    testCaseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TestCase', required: true }],
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: Object.values(RUN_STATUS), default: RUN_STATUS.PENDING },
    dueDate: { type: Date, default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    environment: { type: String, default: '' },
    buildVersion: { type: String, default: '' },
    totalCases: { type: Number, default: 0 },
    passedCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    skippedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

testRunSchema.index({ assignedTo: 1, status: 1 });
testRunSchema.index({ projectId: 1, status: 1 });
testRunSchema.index({ dueDate: 1 });

testRunSchema.plugin(softDeletePlugin);
testRunSchema.plugin(toJSONPlugin);

const TestRun = mongoose.model('TestRun', testRunSchema);
export default TestRun;
