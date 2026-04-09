import mongoose from 'mongoose';
import softDeletePlugin from './plugins/softDelete.js';
import toJSONPlugin from './plugins/toJSON.js';
import { SUITE_STATUS } from '../utils/constants.js';

const testSuiteSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    description: { type: String, default: '', maxlength: 2000 },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: Object.values(SUITE_STATUS), default: SUITE_STATUS.ACTIVE },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

testSuiteSchema.index({ projectId: 1, isDeleted: 1 });

testSuiteSchema.plugin(softDeletePlugin);
testSuiteSchema.plugin(toJSONPlugin);

const TestSuite = mongoose.model('TestSuite', testSuiteSchema);
export default TestSuite;
