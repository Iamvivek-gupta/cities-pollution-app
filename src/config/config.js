require('dotenv').config();

const config = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: process.env.PORT || 3000,
  
  // External APIs
  POLLUTION_API: {
    BASE_URL: 'https://be-recruitment-task.onrender.com',
    USERNAME: 'testuser',
    PASSWORD: 'testpass',
    TIMEOUT: 30000, // 30 seconds
  },
  
  WIKIPEDIA_API: {
    BASE_URL: 'https://en.wikipedia.org/api/rest_v1',
    TIMEOUT: 10000, // 10 seconds
  },
  
  // Caching
  CACHE: {
    TTL: 3600, // 1 hour in seconds
    CHECK_PERIOD: 600, // 10 minutes
    MAX_KEYS: 1000,
  },
  
  // Rate limiting for external APIs
  RATE_LIMITS: {
    WIKIPEDIA_DELAY: 100, // 100ms between requests
    MAX_CONCURRENT_REQUESTS: 5,
  },
  
  // Data validation
  VALIDATION: {
    MIN_CITY_NAME_LENGTH: 2,
    MAX_CITY_NAME_LENGTH: 50,
    REQUIRED_FIELDS: ['city', 'country', 'pollutionLevel'],
  },
};

module.exports = config;