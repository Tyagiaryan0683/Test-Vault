import mongoose from 'mongoose';
import softDeletePlugin from './plugins/softDelete.js';
import toJSONPlugin from './plugins/toJSON.js';
import { EXECUTION_STATUS } from '../utils/constants.js';

const stepResultSchema = new mongoose.Schema({
  stepNumber: { type: Number },
  status: { type: String, enum: Object.values(EXECUTION_STATUS) },
  actualResult: { type: String, default: '' },
  comment: { type: String, default: '' },
}, { _id: false });

const runExecutionResultSchema = new mongoose.Schema(
  {
    testRunId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestRun', required: true, index: true },
    testCaseId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestCase', required: true, index: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    executedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, required: true, enum: Object.values(EXECUTION_STATUS) },
    comment: { type: String, default: '' },
    attachments: [{ type: String }],
    executedAt: { type: Date, default: Date.now },
    duration: { type: Number, default: null },
    stepResults: [stepResultSchema],
  },
  { timestamps: true }
);

runExecutionResultSchema.index({ testRunId: 1, testCaseId: 1 }, { unique: true });
runExecutionResultSchema.index({ executedBy: 1, status: 1 });
runExecutionResultSchema.index({ status: 1 });

runExecutionResultSchema.plugin(softDeletePlugin);
runExecutionResultSchema.plugin(toJSONPlugin);

const RunExecutionResult = mongoose.model('RunExecutionResult', runExecutionResultSchema);
export default RunExecutionResult;
