import mongoose from 'mongoose';
import softDeletePlugin from './plugins/softDelete.js';
import toJSONPlugin from './plugins/toJSON.js';
import { PROJECT_STATUS } from '../utils/constants.js';

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    description: { type: String, default: '', maxlength: 2000 },
    key: { type: String, required: true, trim: true, uppercase: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: Object.values(PROJECT_STATUS), default: PROJECT_STATUS.ACTIVE },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

projectSchema.index({ organizationId: 1, key: 1 }, { unique: true });
projectSchema.index({ organizationId: 1, status: 1 });

projectSchema.plugin(softDeletePlugin);
projectSchema.plugin(toJSONPlugin);

const Project = mongoose.model('Project', projectSchema);
export default Project;
