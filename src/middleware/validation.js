const Joi = require('joi');
const { AppError } = require('./errorHandler');

class ValidationMiddleware {
  /**
   * Validate query parameters for getCities endpoint
   */
  static getCitiesQuery(req, res, next) {
    const schema = Joi.object({
      limit: Joi.number().integer().min(1).max(100).default(50),
      offset: Joi.number().integer().min(0).default(0),
      country: Joi.string().min(2).max(50).optional(),
      minPollution: Joi.number().min(0).max(1000).optional(),
      maxPollution: Joi.number().min(0).max(1000).optional(),
      sortBy: Joi.string().valid('pollutionLevel', 'city', 'country').default('pollutionLevel'),
      sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
    });
    
    const { error, value } = schema.validate(req.query, {
      allowUnknown: false,
      stripUnknown: true,
    });
    
    if (error) {
      const message = error.details.map(detail => detail.message).join(', ');
      return next(new AppError(`Validation error: ${message}`, 400));
    }
    
    // Additional validation for min/max pollution
    if (value.minPollution && value.maxPollution && value.minPollution > value.maxPollution) {
      return next(new AppError('minPollution cannot be greater than maxPollution', 400));
    }
    
    req.validatedQuery = value;
    next();
  }
  
  /**
   * Generic validation middleware factory
   * @param {Object} schema - Joi schema object
   * @param {string} property - Property to validate (body, query, params)
   */
  static validate(schema, property = 'body') {
    return (req, res, next) => {
      const { error, value } = schema.validate(req[property], {
        allowUnknown: false,
        stripUnknown: true,
      });
      
      if (error) {
        const message = error.details.map(detail => detail.message).join(', ');
        return next(new AppError(`Validation error: ${message}`, 400));
      }
      
      req[`validated${property.charAt(0).toUpperCase() + property.slice(1)}`] = value;
      next();
    };
  }
}

module.exports = ValidationMiddleware;