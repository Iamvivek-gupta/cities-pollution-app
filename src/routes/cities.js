const express = require('express');
const CitiesController = require('../controllers/CitiesController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validation');

const router = express.Router();

/**
 * @route GET /api/cities
 * @desc Get the most polluted cities by country
 * @access Public
 * @returns {Object} JSON response with cities data
 */
router.get(
  '/cities',
  validate.getCitiesQuery,
  asyncHandler(CitiesController.getCities)
);

module.exports = router;