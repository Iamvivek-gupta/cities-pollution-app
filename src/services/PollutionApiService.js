const axios = require('axios');
const config = require('../config/config');
const logger = require('../utils/logger');
const { AppError } = require('../middleware/errorHandler');

class PollutionApiService {
  constructor() {
    // Create axios instance with default configuration
    this.client = axios.create({
      baseURL: config.POLLUTION_API.BASE_URL,
      timeout: config.POLLUTION_API.TIMEOUT,
      auth: {
        username: config.POLLUTION_API.USERNAME,
        password: config.POLLUTION_API.PASSWORD,
      },
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Cities-Pollution-API/1.0.0',
      },
    });
    
    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.debug(`Making request to: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('Request interceptor error:', error);
        return Promise.reject(error);
      }
    );
    
    // Add response interceptor for logging and error handling
    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`Response received: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        logger.error('API request failed:', {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
          message: error.message,
        });
        return Promise.reject(error);
      }
    );
  }
  
  /**
   * Fetch pollution data from the external API
   * @returns {Array} Array of pollution data
   */
  async getPollutionData() {
    try {
      logger.info('Fetching pollution data from external API');
      
      const response = await this.client.get('/pollution-data');
      
      if (!response.data || !Array.isArray(response.data)) {
        throw new AppError('Invalid response format from pollution API', 502);
      }
      
      logger.info(`Successfully fetched ${response.data.length} pollution records`);
      return response.data;
      
    } catch (error) {
      if (error.response?.status === 401) {
        throw new AppError('Authentication failed with pollution API', 401);
      }
      
      if (error.response?.status === 429) {
        throw new AppError('Rate limit exceeded for pollution API', 429);
      }
      
      if (error.code === 'ECONNABORTED') {
        throw new AppError('Pollution API request timeout', 408);
      }
      
      if (error.isAxiosError) {
        throw new AppError(
          `Pollution API error: ${error.message}`,
          error.response?.status || 503
        );
      }
      
      logger.error('Unexpected error fetching pollution data:', error);
      throw new AppError('Failed to fetch pollution data', 503);
    }
  }
  
  /**
   * Health check for the pollution API
   * @returns {boolean} True if API is healthy
   */
  async healthCheck() {
    try {
      const response = await this.client.get('/health', { timeout: 5000 });
      return response.status === 200;
    } catch (error) {
      logger.warn('Pollution API health check failed:', error.message);
      return false;
    }
  }
}

// Export singleton instance
module.exports = new PollutionApiService();