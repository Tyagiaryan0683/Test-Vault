import AppError from '../utils/AppError.js';

const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      }));
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR'));
    }

    req.body = value;
    next();
  };
};

export default validate;
