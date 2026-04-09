import mongoose from 'mongoose';
import softDeletePlugin from './plugins/softDelete.js';
import toJSONPlugin from './plugins/toJSON.js';
import { CASE_STATUS, CASE_PRIORITY, CASE_TYPE } from '../utils/constants.js';

const stepSchema = new mongoose.Schema({
  stepNumber: { type: Number, required: true },
  action: { type: String, required: true },
  expectedResult: { type: String, required: true },
}, { _id: false });

const testCaseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 500 },
    description: { type: String, default: '' },
    preconditions: { type: String, default: '' },
    steps: { type: [stepSchema], required: true, validate: [v => v.length > 0, 'At least one step is required'] },
    suiteId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestSuite', required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    priority: { type: String, enum: Object.values(CASE_PRIORITY), default: CASE_PRIORITY.MEDIUM },
    type: { type: String, enum: Object.values(CASE_TYPE), default: CASE_TYPE.FUNCTIONAL },
    status: { type: String, enum: Object.values(CASE_STATUS), default: CASE_STATUS.ACTIVE },
    tags: [{ type: String, trim: true }],
    estimatedTime: { type: Number, default: null },
  },
  { timestamps: true }
);

testCaseSchema.index({ projectId: 1, isDeleted: 1 });
testCaseSchema.index({ suiteId: 1, isDeleted: 1 });
testCaseSchema.index({ priority: 1 });

testCaseSchema.plugin(softDeletePlugin);
testCaseSchema.plugin(toJSONPlugin);

const TestCase = mongoose.model('TestCase', testCaseSchema);
export default TestCase;
