const Joi = require('joi');

const createProjectSchema = Joi.object({
  customerId:  Joi.string().trim().required().messages({ 'any.required': 'Customer mapping is required' }),
  projectName: Joi.string().trim().required().messages({ 'any.required': 'Project name is required' }),
  description: Joi.string().trim().allow('', null),
  status:      Joi.string().valid('planned', 'in_progress', 'completed', 'on_hold').default('planned'),
  runningFoot: Joi.number().min(0).default(0),
  height:      Joi.number().min(0).default(0),
  projectArea: Joi.number().min(0).default(0),
  perSqftPrice: Joi.number().min(0).default(0),
  withGst:     Joi.boolean().default(true),
  gstRate:     Joi.number().min(0).default(18),
  gstAmount:   Joi.number().min(0).default(0),
  totalAmount: Joi.number().min(0).default(0),
});

const updateProjectSchema = Joi.object({
  projectName: Joi.string().trim(),
  description: Joi.string().trim().allow('', null),
  status:      Joi.string().valid('planned', 'in_progress', 'completed', 'on_hold'),
  runningFoot: Joi.number().min(0),
  height:      Joi.number().min(0),
  projectArea: Joi.number().min(0),
  perSqftPrice: Joi.number().min(0),
  withGst:     Joi.boolean(),
  gstRate:     Joi.number().min(0),
  gstAmount:   Joi.number().min(0),
  totalAmount: Joi.number().min(0),
});

const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const errors = error.details.map((d) => d.message);
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  next();
};

module.exports = { createProjectSchema, updateProjectSchema, validate };
