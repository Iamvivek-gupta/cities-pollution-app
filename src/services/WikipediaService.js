const axios = require('axios');
const config = require('../config/config');
const logger = require('../utils/logger');
const CacheService = require('./CacheService');

class WikipediaService {
  constructor() {
    this.client = axios.create({
      baseURL: config.WIKIPEDIA_API.BASE_URL,
      timeout: config.WIKIPEDIA_API.TIMEOUT,
      headers: {
        'User-Agent': 'Cities-Pollution-API/1.0.0 (contact@example.com)',
        'Accept': 'application/json',
      },
    });
    
    // Rate limiting queue
    this.requestQueue = [];
    this.isProcessing = false;
    this.lastRequestTime = 0;
  }
  
  /**
   * Get city description from Wikipedia
   * @param {string} cityName - Name of the city
   * @returns {string|null} City description or null if not found
   */
  async getCityDescription(cityName) {
    const cacheKey = `wiki_${cityName.toLowerCase().replace(/\s+/g, '_')}`;
    
    // Check cache first
    const cachedDescription = CacheService.get(cacheKey);
    if (cachedDescription !== undefined) {
      return cachedDescription;
    }
    
    try {
      // Add to queue for rate limiting
      const description = await this.queueRequest(async () => {
        return await this.fetchCityDescription(cityName);
      });
      
      // Cache the result (even if null)
      CacheService.set(cacheKey, description);
      
      return description;
      
    } catch (error) {
      logger.warn(`Failed to get Wikipedia description for ${cityName}:`, error.message);
      
      // Cache negative results to avoid repeated failed requests
      CacheService.set(cacheKey, null);
      return null;
    }
  }
  
  /**
   * Fetch city description with multiple strategies
   * @param {string} cityName - Name of the city
   * @returns {string|null} City description
   */
  async fetchCityDescription(cityName) {
    // Strategy 1: Direct page lookup
    try {
      const description = await this.getPageSummary(cityName);
      if (description) return description;
    } catch (error) {
      logger.debug(`Direct lookup failed for ${cityName}:`, error.message);
    }
    
    // Strategy 2: Search and then get summary
    try {
      const searchResults = await this.searchPages(cityName);
      if (searchResults && searchResults.length > 0) {
        // Try the first few search results
        for (const result of searchResults.slice(0, 3)) {
          try {
            const description = await this.getPageSummary(result.title);
            if (description && this.isValidCityDescription(description, cityName)) {
              return description;
            }
          } catch (error) {
            logger.debug(`Failed to get summary for ${result.title}:`, error.message);
            continue;
          }
        }
      }
    } catch (error) {
      logger.debug(`Search strategy failed for ${cityName}:`, error.message);
    }
    
    return null;
  }
  
  /**
   * Get page summary from Wikipedia
   * @param {string} title - Page title
   * @returns {string|null} Page summary
   */
  async getPageSummary(title) {
    const encodedTitle = encodeURIComponent(title);
    const url = `/page/summary/${encodedTitle}`;
    
    const response = await this.client.get(url);
    
    if (response.data && response.data.extract) {
      // Return first 200 characters of the extract
      return response.data.extract.substring(0, 200).trim() + 
             (response.data.extract.length > 200 ? '...' : '');
    }
    
    return null;
  }
  
  /**
   * Search for pages on Wikipedia
   * @param {string} query - Search query
   * @returns {Array} Search results
   */
  async searchPages(query) {
    const params = {
      action: 'query',
      list: 'search',
      srsearch: `${query} city`,
      format: 'json',
      srlimit: 5,
    };
    
    const searchUrl = 'https://en.wikipedia.org/w/api.php';
    const response = await axios.get(searchUrl, { 
      params,
      timeout: config.WIKIPEDIA_API.TIMEOUT,
      headers: this.client.defaults.headers,
    });
    
    return response.data?.query?.search || [];
  }
  
  /**
   * Validate if the description is relevant to the city
   * @param {string} description - Description text
   * @param {string} cityName - Original city name
   * @returns {boolean} True if valid
   */
  isValidCityDescription(description, cityName) {
    if (!description || description.length < 20) return false;
    
    const lowerDescription = description.toLowerCase();
    const lowerCityName = cityName.toLowerCase();
    
    // Check if description contains city-related keywords
    const cityKeywords = ['city', 'town', 'municipality', 'capital', 'urban', 'metropolitan'];
    const hasValidKeywords = cityKeywords.some(keyword => 
      lowerDescription.includes(keyword)
    );
    
    // Check if city name appears in description
    const containsCityName = lowerDescription.includes(lowerCityName);
    
    return hasValidKeywords || containsCityName;
  }
  
  /**
   * Queue requests to respect rate limits
   * @param {Function} requestFn - Function to execute
   * @returns {Promise} Request result
   */
  async queueRequest(requestFn) {
    return new Promise((resolve, reject) => {
      this.requestQueue.push({ requestFn, resolve, reject });
      this.processQueue();
    });
  }
  
  /**
   * Process the request queue with rate limiting
   */
  async processQueue() {
    if (this.isProcessing || this.requestQueue.length === 0) {
      return;
    }
    
    this.isProcessing = true;
    
    while (this.requestQueue.length > 0) {
      const { requestFn, resolve, reject } = this.requestQueue.shift();
      
      try {
        // Ensure minimum delay between requests
        const timeSinceLastRequest = Date.now() - this.lastRequestTime;
        const minDelay = config.RATE_LIMITS.WIKIPEDIA_DELAY;
        
        if (timeSinceLastRequest < minDelay) {
          await this.delay(minDelay - timeSinceLastRequest);
        }
        
        const result = await requestFn();
        this.lastRequestTime = Date.now();
        resolve(result);
        
      } catch (error) {
        reject(error);
      }
    }
    
    this.isProcessing = false;
  }
  
  /**
   * Utility method to add delay
   * @param {number} ms - Milliseconds to delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
module.exports = new WikipediaService();