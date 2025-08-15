# Cities Pollution API

A production-quality Node.js/Express.js backend service that fetches pollution data from an external API, normalizes and validates the data, enriches it with Wikipedia descriptions, and returns the most polluted cities by country.

## 🏗️ Architecture

This application follows clean architecture principles with clear separation of concerns:

```
src/
├── config/           # Configuration management
├── controllers/      # Request/response handling
├── services/         # Business logic layer
├── middleware/       # Express middleware
├── routes/           # API route definitions
└── utils/            # Utility functions
```

### Key Design Patterns

- **Service Layer Pattern**: Business logic separated from controllers
- **Repository Pattern**: Data access abstraction
- **Singleton Pattern**: For shared services (Cache, API clients)
- **Middleware Pattern**: For cross-cutting concerns (logging, validation, error handling)
- **Factory Pattern**: For validation middleware

## 🚀 Features

- **Data Normalization**: Intelligent filtering of corrupted/invalid city data
- **Wikipedia Integration**: Automatic enrichment with city descriptions
- **Caching**: In-memory caching to reduce API calls and improve performance
- **Rate Limiting**: Respects external API rate limits
- **Error Handling**: Comprehensive error handling with proper HTTP status codes
- **Logging**: Structured logging with Winston
- **Validation**: Request validation with Joi
- **Security**: Security headers with Helmet
- **Performance**: Compression and optimized data processing

## 🏃‍♂️ Quick Start

### Prerequisites

- Node.js >= 16.0.0
- npm >= 8.0.0

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd cities-pollution-api

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start the server
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## 📡 API Endpoints

### GET /api/cities

Fetches the most polluted cities by country with Wikipedia descriptions.

**Query Parameters:**
- `limit` (optional): Number of results to return (1-100, default: 50)
- `offset` (optional): Number of results to skip (default: 0)
- `country` (optional): Filter by specific country
- `minPollution` (optional): Minimum pollution level (0-1000)
- `maxPollution` (optional): Maximum pollution level (0-1000)
- `sortBy` (optional): Sort field (`pollutionLevel`, `city`, `country`, default: `pollutionLevel`)
- `sortOrder` (optional): Sort order (`asc`, `desc`, default: `desc`)

**Response Format:**
```json
{
  "success": true,
  "data": {
    "cities": [
      {
        "city": "New Delhi",
        "country": "India",
        "pollutionLevel": 350.5,
        "description": "New Delhi is the capital of India and a major cultural and political center..."
      }
    ],
    "metadata": {
      "totalProcessed": 1000,
      "validCities": 750,
      "finalResults": 25,
      "processedAt": "2023-12-07T10:30:00.000Z"
    }
  },
  "meta": {
    "processingTime": "2500ms",
    "timestamp": "2023-12-07T10:30:00.000Z"
  }
}
```

### GET /health

Health check endpoint.

## 🔍 Data Validation & City Detection

### How We Determine if Something is a City

The application uses a multi-layered approach to identify valid cities:

#### 1. **Field Extraction**
- Searches for city names in multiple possible fields: `city`, `cityName`, `name`, `location`, `place`
- Extracts country names from: `country`, `countryName`, `nation`, `region`
- Finds pollution levels in: `pollutionLevel`, `pollution`, `level`, `value`, `pollutionIndex`, `index`, `score`, `rating`

#### 2. **Name Validation**
- **Length**: City names must be 2-50 characters
- **Content**: Must contain at least one letter
- **Pattern Matching**: Filters out invalid patterns:
  - Pure numbers
  - Test/placeholder data (test, example, sample, dummy, fake)
  - Null indicators (null, undefined, n/a, none)
  - Placeholder values (xxx, yyy, zzz)
  - HTML/JSON artifacts

#### 3. **Data Normalization**
- Trims whitespace
- Normalizes multiple spaces to single spaces
- Removes special characters (except hyphens, apostrophes, dots)
- Converts to title case

#### 4. **Pollution Level Validation**
- Must be a finite number
- Range: 0-1000 (reasonable pollution index range)
- Handles various data types and formats

#### 5. **Wikipedia Validation**
- Fetches descriptions from Wikipedia API
- Validates descriptions contain city-related keywords
- Falls back to search if direct lookup fails
- Caches results to avoid repeated API calls

## 🏛️ Service Architecture

### Core Services

1. **CitiesService**: Main business logic orchestrator
2. **PollutionApiService**: External API integration with authentication
3. **WikipediaService**: Wikipedia API integration with rate limiting
4. **DataNormalizationService**: Data cleaning and validation
5. **CacheService**: In-memory caching with TTL

### Error Handling Strategy

- **Operational Errors**: User-facing errors with appropriate HTTP status codes
- **Programming Errors**: Logged but not exposed to users
- **External API Errors**: Wrapped with appropriate error messages
- **Graceful Degradation**: Service continues even if Wikipedia fails

## 📊 Performance Optimizations

- **Caching**: 1-hour TTL for processed results
- **Rate Limiting**: Respectful API usage
- **Batch Processing**: Wikipedia requests processed in batches
- **Request Queuing**: Controlled concurrent requests
- **Data Streaming**: Efficient memory usage for large datasets

## 🔒 Security Features

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: API abuse prevention
- **Input Validation**: Comprehensive request validation
- **Error Sanitization**: No sensitive data in error responses

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run linting
npm run lint

# Fix linting issues
npm run lint:fix
```

## 📝 Logging

Structured logging with Winston:
- **Development**: Console output with colors
- **Production**: File-based logging with rotation
- **Levels**: Error, warn, info, debug
- **Context**: Request IDs, performance metrics, error tracking

## 🐳 Docker Support

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY src/ ./src/
EXPOSE 3000
CMD ["npm", "start"]
```

## 🔧 Configuration

Environment-based configuration with sensible defaults:
- API credentials and endpoints
- Cache settings
- Rate limiting parameters
- Logging levels
- Performance tuning

## ⚠️ Limitations & Assumptions

### Limitations

1. **Wikipedia API**: 
   - Rate limited to prevent abuse
   - English Wikipedia only
   - May not have descriptions for all cities

2. **Data Quality**: 
   - Depends on external API data quality
   - Some valid cities might be filtered if they don't match patterns

3. **Memory Usage**: 
   - In-memory caching limited by available RAM
   - Large datasets may require pagination

4. **External Dependencies**: 
   - Service availability depends on external APIs
   - Network issues can affect performance

### Assumptions

1. **Pollution Data**: 
   - Pollution levels are numeric values between 0-1000
   - Higher values indicate more pollution

2. **Data Format**: 
   - External API returns JSON array
   - Required fields exist but may have different names

3. **City Names**: 
   - Valid cities have recognizable name patterns
   - Unicode/international characters are supported

4. **Performance**: 
   - Acceptable response time is under 5 seconds
   - Caching significantly improves subsequent requests

## 🚀 Deployment

### Production Considerations

1. **Environment Variables**: Set all required env vars
2. **Process Management**: Use PM2 or similar for process management
3. **Reverse Proxy**: Use nginx for load balancing and SSL
4. **Monitoring**: Implement health checks and metrics collection
5. **Logging**: Configure log aggregation and monitoring
6. **Scaling**: Horizontal scaling with load balancer

### Health Monitoring