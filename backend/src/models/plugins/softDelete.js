const softDeletePlugin = (schema) => {
  schema.add({
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: schema.constructor.Types.ObjectId, ref: 'User', default: null },
  });

  schema.pre(/^find/, function (next) {
    if (!this.getOptions().includeDeleted) {
      this.where({ isDeleted: false });
    }
    next();
  });

  schema.pre('countDocuments', function (next) {
    if (!this.getOptions().includeDeleted) {
      this.where({ isDeleted: false });
    }
    next();
  });

  schema.statics.softDelete = async function (id, deletedBy, options = {}) {
    return this.findByIdAndUpdate(
      id,
      { isDeleted: true, deletedAt: new Date(), deletedBy },
      { new: true, ...options }
    );
  };
};

export default softDeletePlugin;
