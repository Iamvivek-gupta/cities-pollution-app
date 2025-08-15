const config = require('../config/config');
const logger = require('../utils/logger');

class DataNormalizationService {
  /**
   * Normalize and filter city data
   * @param {Array} rawData - Raw pollution data
   * @returns {Array} Normalized and validated city data
   */
  static normalizeAndFilterCities(rawData) {
    if (!Array.isArray(rawData)) {
      logger.warn('Invalid raw data format - expected array');
      return [];
    }
    
    const validCities = [];
    let processedCount = 0;
    let validCount = 0;
    
    for (const item of rawData) {
      processedCount++;
      
      try {
        const normalizedCity = this.normalizeCity(item);
        
        if (this.isValidCity(normalizedCity)) {
          validCities.push(normalizedCity);
          validCount++;
        }
      } catch (error) {
        logger.debug(`Failed to normalize item ${processedCount}:`, error.message);
      }
    }
    
    logger.info(`Data normalization complete: ${validCount}/${processedCount} valid cities`);
    return validCities;
  }
  
  /**
   * Normalize a single city record
   * @param {Object} rawCity - Raw city data
   * @returns {Object} Normalized city data
   */
  static normalizeCity(rawCity) {
    if (!rawCity || typeof rawCity !== 'object') {
      throw new Error('Invalid city data format');
    }
    
    // Extract and normalize fields with multiple possible field names
    const city = this.extractCityName(rawCity);
    const country = this.extractCountryName(rawCity);
    const pollutionLevel = this.extractPollutionLevel(rawCity);
    
    return {
      city: this.normalizeName(city),
      country: this.normalizeName(country),
      pollutionLevel: parseFloat(pollutionLevel),
      originalData: rawCity, // Keep for debugging
    };
  }
  
  /**
   * Extract city name from various possible field names
   * @param {Object} data - Raw data object
   * @returns {string} City name
   */
  static extractCityName(data) {
    const possibleFields = ['city', 'cityName', 'name', 'location', 'place'];
    
    for (const field of possibleFields) {
      if (data[field] && typeof data[field] === 'string') {
        return data[field];
      }
    }
    
    throw new Error('No valid city name found');
  }
  
  /**
   * Extract country name from various possible field names
   * @param {Object} data - Raw data object
   * @returns {string} Country name
   */
  static extractCountryName(data) {
    const possibleFields = ['country', 'countryName', 'nation', 'region'];
    
    for (const field of possibleFields) {
      if (data[field] && typeof data[field] === 'string') {
        return data[field];
      }
    }
    
    throw new Error('No valid country name found');
  }
  
  /**
   * Extract pollution level from various possible field names
   * @param {Object} data - Raw data object
   * @returns {number} Pollution level
   */
  static extractPollutionLevel(data) {
    const possibleFields = [
      'pollutionLevel', 'pollution', 'level', 'value', 
      'pollutionIndex', 'index', 'score', 'rating'
    ];
    
    for (const field of possibleFields) {
      if (data[field] !== undefined && data[field] !== null) {
        const value = parseFloat(data[field]);
        if (!isNaN(value) && isFinite(value)) {
          return value;
        }
      }
    }
    
    throw new Error('No valid pollution level found');
  }
  
  /**
   * Normalize name (city or country)
   * @param {string} name - Raw name
   * @returns {string} Normalized name
   */
  static normalizeName(name) {
    if (!name || typeof name !== 'string') {
      throw new Error('Invalid name');
    }
    
    return name
      .trim()
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/[^\w\s\-'\.]/g, '') // Remove special characters except hyphens, apostrophes, and dots
      .replace(/\b\w/g, char => char.toUpperCase()); // Title case
  }
  
  /**
   * Validate if the normalized data represents a valid city
   * @param {Object} cityData - Normalized city data
   * @returns {boolean} True if valid
   */
  static isValidCity(cityData) {
    try {
      // Check required fields
      if (!cityData.city || !cityData.country || cityData.pollutionLevel === undefined) {
        return false;
      }
      
      // Validate city name
      if (!this.isValidCityName(cityData.city)) {
        return false;
      }
      
      // Validate country name
      if (!this.isValidCountryName(cityData.country)) {
        return false;
      }
      
      // Validate pollution level
      if (!this.isValidPollutionLevel(cityData.pollutionLevel)) {
        return false;
      }
      
      return true;
      
    } catch (error) {
      logger.debug('City validation failed:', error.message);
      return false;
    }
  }
  
  /**
   * Validate city name
   * @param {string} cityName - City name to validate
   * @returns {boolean} True if valid
   */
  static isValidCityName(cityName) {
    if (!cityName || typeof cityName !== 'string') return false;
    
    const trimmed = cityName.trim();
    
    // Length check
    if (trimmed.length < config.VALIDATION.MIN_CITY_NAME_LENGTH || 
        trimmed.length > config.VALIDATION.MAX_CITY_NAME_LENGTH) {
      return false;
    }
    
    // Invalid patterns
    const invalidPatterns = [
      /^\d+$/, // Only numbers
      /^[^a-zA-Z]*$/, // No letters
      /test|example|sample|dummy|fake/i, // Test data
      /null|undefined|n\/a|none/i, // Null values
      /xxx|yyy|zzz/i, // Placeholder values
      /[<>{}[\]]/, // HTML/JSON artifacts
    ];
    
    for (const pattern of invalidPatterns) {
      if (pattern.test(trimmed)) {
        return false;
      }
    }
    
    // Must contain at least one letter
    if (!/[a-zA-Z]/.test(trimmed)) {
      return false;
    }
    
    return true;
  }
  
  /**
   * Validate country name
   * @param {string} countryName - Country name to validate
   * @returns {boolean} True if valid
   */
  static isValidCountryName(countryName) {
    if (!countryName || typeof countryName !== 'string') return false;
    
    const trimmed = countryName.trim();
    
    // Basic validation (similar to city name)
    if (trimmed.length < 2 || trimmed.length > 50) {
      return false;
    }
    
    // Invalid patterns
    const invalidPatterns = [
      /^\d+$/, // Only numbers
      /^[^a-zA-Z]*$/, // No letters
      /test|example|sample|dummy|fake/i, // Test data
      /null|undefined|n\/a|none/i, // Null values
    ];
    
    for (const pattern of invalidPatterns) {
      if (pattern.test(trimmed)) {
        return false;
      }
    }
    
    return true;
  }
  
  /**
   * Validate pollution level
   * @param {number} level - Pollution level to validate
   * @returns {boolean} True if valid
   */
  static isValidPollutionLevel(level) {
    if (typeof level !== 'number' || isNaN(level) || !isFinite(level)) {
      return false;
    }
    
    // Reasonable range for pollution levels (0-1000)
    if (level < 0 || level > 1000) {
      return false;
    }
    
    return true;
  }
}

module.exports = DataNormalizationService;