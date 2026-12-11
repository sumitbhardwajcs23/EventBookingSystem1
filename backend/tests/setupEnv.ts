import dotenv from 'dotenv';

dotenv.config();

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-at-least-32-chars';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
process.env.BCRYPT_COST = process.env.BCRYPT_COST || '10';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

const baseTestUrl =
  process.env.TEST_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/ticketing_test';
const sep = baseTestUrl.includes('?') ? '&' : '?';
process.env.DATABASE_URL = baseTestUrl.includes('connection_limit')
  ? baseTestUrl
  : `${baseTestUrl}${sep}connection_limit=25&pool_timeout=30`;
