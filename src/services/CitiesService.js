const PollutionApiService = require('./PollutionApiService');
const WikipediaService = require('./WikipediaService');
const DataNormalizationService = require('./DataNormalizationService');
const CacheService = require('./CacheService');
const logger = require('../utils/logger');
const { AppError } = require('../middleware/errorHandler');

class CitiesService {
  /**
   * Get the most polluted cities by country with enriched data
   * @param {Object} options - Query options
   * @returns {Object} Processed cities data
   */
  static async getMostPollutedCities(options = {}) {
    const cacheKey = `cities_${JSON.stringify(options)}`;
    
    try {
      // Check cache first
      const cachedResult = CacheService.get(cacheKey);
      if (cachedResult) {
        logger.info('Returning cached result for cities');
        return cachedResult;
      }
      
      logger.info('Starting cities data processing pipeline');
      
      // Step 1: Fetch raw data from pollution API
      const rawData = await PollutionApiService.getPollutionData();
      logger.info(`Fetched ${rawData.length} raw pollution records`);
      
      // Step 2: Normalize and validate data
      const normalizedCities = DataNormalizationService.normalizeAndFilterCities(rawData);
      logger.info(`Normalized to ${normalizedCities.length} valid cities`);
      
      if (normalizedCities.length === 0) {
        throw new AppError('No valid cities found in the data', 404);
      }
      
      // Step 3: Find most polluted city per country
      const mostPollutedByCountry = this.findMostPollutedByCountry(normalizedCities);
      logger.info(`Found ${mostPollutedByCountry.length} most polluted cities by country`);
      
      // Step 4: Enrich with Wikipedia descriptions
      const enrichedCities = await this.enrichWithWikipediaData(mostPollutedByCountry);
      logger.info('Enriched cities with Wikipedia descriptions');
      
      const result = {
        cities: enrichedCities,
        metadata: {
          totalProcessed: rawData.length,
          validCities: normalizedCities.length,
          finalResults: enrichedCities.length,
          processedAt: new Date().toISOString(),
        },
      };
      
      // Cache the result
      CacheService.set(cacheKey, result);
      
      return result;
      
    } catch (error) {
      logger.error('Error in getMostPollutedCities:', error);
      throw error;
    }
  }
  
  /**
   * Find the most polluted city for each country
   * @param {Array} cities - Array of normalized city objects
   * @returns {Array} Most polluted cities by country
   */
  static findMostPollutedByCountry(cities) {
    const countryMap = new Map();
    
    cities.forEach(city => {
      const country = city.country;
      const currentMostPolluted = countryMap.get(country);
      
      if (!currentMostPolluted || city.pollutionLevel > currentMostPolluted.pollutionLevel) {
        countryMap.set(country, city);
      }
    });
    
    return Array.from(countryMap.values()).sort((a, b) => 
      b.pollutionLevel - a.pollutionLevel
    );
  }
  
  /**
   * Enrich cities with Wikipedia descriptions
   * @param {Array} cities - Array of city objects
   * @returns {Array} Cities enriched with Wikipedia descriptions
   */
  static async enrichWithWikipediaData(cities) {
    const enrichedCities = [];
    
    // Process cities in batches to avoid overwhelming the Wikipedia API
    const batchSize = 5;
    for (let i = 0; i < cities.length; i += batchSize) {
      const batch = cities.slice(i, i + batchSize);
      
      const enrichedBatch = await Promise.all(
        batch.map(async (city) => {
          try {
            const description = await WikipediaService.getCityDescription(city.city);
            return {
              ...city,
              description: description || 'Description not available',
            };
          } catch (error) {
            logger.warn(`Failed to get Wikipedia description for ${city.city}:`, error.message);
            return {
              ...city,
              description: 'Description not available',
            };
          }
        })
      );
      
      enrichedCities.push(...enrichedBatch);
      
      // Small delay between batches to respect rate limits
      if (i + batchSize < cities.length) {
        await this.delay(200);
      }
    }
    
    return enrichedCities;
  }
  
  /**
   * Utility method to add delay
   * @param {number} ms - Milliseconds to delay
   */
  static delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = CitiesService;