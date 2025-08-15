const CitiesService = require('../services/CitiesService');
const logger = require('../utils/logger');

class CitiesController {
  /**
   * Get the most polluted cities by country
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getCities(req, res) {
    const startTime = Date.now();
    
    logger.info('Processing cities request', {
      query: req.query,
      ip: req.ip,
    });
    
    try {
      const result = await CitiesService.getMostPollutedCities(req.query);
      
      const processingTime = Date.now() - startTime;
      
      logger.info('Cities request processed successfully', {
        processingTime,
        resultCount: result.cities.length,
      });
      
      res.status(200).json({
        success: true,
        data: result,
        meta: {
          processingTime: `${processingTime}ms`,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      logger.error('Error processing cities request:', {
        error: error.message,
        stack: error.stack,
        processingTime: Date.now() - startTime,
      });
      
      throw error; // Let error handler middleware handle it
    }
  }
}

module.exports = CitiesController;