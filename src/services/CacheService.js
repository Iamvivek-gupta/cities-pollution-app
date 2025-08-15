const NodeCache = require('node-cache');
const config = require('../config/config');
const logger = require('../utils/logger');

class CacheService {
  constructor() {
    this.cache = new NodeCache({
      stdTTL: config.CACHE.TTL,
      checkperiod: config.CACHE.CHECK_PERIOD,
      maxKeys: config.CACHE.MAX_KEYS,
      deleteOnExpire: true,
      useClones: false, // For better performance
    });
    
    // Event listeners for cache monitoring
    this.cache.on('set', (key, value) => {
      logger.debug(`Cache SET: ${key}`);
    });
    
    this.cache.on('del', (key, value) => {
      logger.debug(`Cache DEL: ${key}`);
    });
    
    this.cache.on('expired', (key, value) => {
      logger.debug(`Cache EXPIRED: ${key}`);
    });
    
    this.cache.on('flush', () => {
      logger.info('Cache flushed');
    });
  }
  
  /**
   * Get value from cache
   * @param {string} key - Cache key
   * @returns {*} Cached value or undefined
   */
  get(key) {
    try {
      const value = this.cache.get(key);
      if (value !== undefined) {
        logger.debug(`Cache HIT: ${key}`);
      } else {
        logger.debug(`Cache MISS: ${key}`);
      }
      return value;
    } catch (error) {
      logger.error(`Cache GET error for key ${key}:`, error);
      return undefined;
    }
  }
  
  /**
   * Set value in cache
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   * @param {number} ttl - Time to live in seconds (optional)
   * @returns {boolean} Success status
   */
  set(key, value, ttl = null) {
    try {
      const success = this.cache.set(key, value, ttl || config.CACHE.TTL);
      if (success) {
        logger.debug(`Cache SET success: ${key}`);
      } else {
        logger.warn(`Cache SET failed: ${key}`);
      }
      return success;
    } catch (error) {
      logger.error(`Cache SET error for key ${key}:`, error);
      return false;
    }
  }
  
  /**
   * Delete value from cache
   * @param {string} key - Cache key
   * @returns {number} Number of deleted entries
   */
  del(key) {
    try {
      const deletedCount = this.cache.del(key);
      logger.debug(`Cache DEL: ${key} (deleted: ${deletedCount})`);
      return deletedCount;
    } catch (error) {
      logger.error(`Cache DEL error for key ${key}:`, error);
      return 0;
    }
  }
  
  /**
   * Check if key exists in cache
   * @param {string} key - Cache key
   * @returns {boolean} True if key exists
   */
  has(key) {
    try {
      return this.cache.has(key);
    } catch (error) {
      logger.error(`Cache HAS error for key ${key}:`, error);
      return false;
    }
  }
  
  /**
   * Get cache statistics
   * @returns {Object} Cache statistics
   */
  getStats() {
    try {
      const stats = this.cache.getStats();
      return {
        keys: stats.keys,
        hits: stats.hits,
        misses: stats.misses,
        hitRate: stats.hits / (stats.hits + stats.misses) || 0,
        ksize: stats.ksize,
        vsize: stats.vsize,
      };
    } catch (error) {
      logger.error('Error getting cache stats:', error);
      return null;
    }
  }
  
  /**
   * Flush all cache entries
   */
  flush() {
    try {
      this.cache.flushAll();
      logger.info('Cache flushed successfully');
    } catch (error) {
      logger.error('Error flushing cache:', error);
    }
  }
  
  /**
   * Get all cache keys
   * @returns {Array} Array of cache keys
   */
  keys() {
    try {
      return this.cache.keys();
    } catch (error) {
      logger.error('Error getting cache keys:', error);
      return [];
    }
  }
  
  /**
   * Set multiple values at once
   * @param {Array} keyValuePairs - Array of {key, val, ttl} objects
   * @returns {boolean} Success status
   */
  mset(keyValuePairs) {
    try {
      const success = this.cache.mset(keyValuePairs);
      logger.debug(`Cache MSET: ${keyValuePairs.length} items`);
      return success;
    } catch (error) {
      logger.error('Cache MSET error:', error);
      return false;
    }
  }
  
  /**
   * Get multiple values at once
   * @param {Array} keys - Array of cache keys
   * @returns {Object} Object with key-value pairs
   */
  mget(keys) {
    try {
      const values = this.cache.mget(keys);
      logger.debug(`Cache MGET: ${keys.length} keys, ${Object.keys(values).length} hits`);
      return values;
    } catch (error) {
      logger.error('Cache MGET error:', error);
      return {};
    }
  }
  
  /**
   * Get cache key with TTL information
   * @param {string} key - Cache key
   * @returns {Object|undefined} Object with value and ttl, or undefined
   */
  getTtl(key) {
    try {
      const ttl = this.cache.getTtl(key);
      const value = this.cache.get(key);
      
      if (value !== undefined && ttl) {
        return {
          value,
          ttl,
          expiresAt: new Date(ttl),
          remainingMs: ttl - Date.now(),
        };
      }
      
      return undefined;
    } catch (error) {
      logger.error(`Cache getTtl error for key ${key}:`, error);
      return undefined;
    }
  }
  
  /**
   * Update TTL for existing key
   * @param {string} key - Cache key
   * @param {number} ttl - New TTL in seconds
   * @returns {boolean} Success status
   */
  updateTtl(key, ttl) {
    try {
      const success = this.cache.ttl(key, ttl);
      logger.debug(`Cache TTL updated for ${key}: ${ttl}s`);
      return success;
    } catch (error) {
      logger.error(`Cache updateTtl error for key ${key}:`, error);
      return false;
    }
  }
}

// Export singleton instance
module.exports = new CacheService();