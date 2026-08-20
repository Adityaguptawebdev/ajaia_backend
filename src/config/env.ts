import dotenv from 'dotenv';

dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  mongodbUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/ajaia-docs'),
  jwtSecret: required('JWT_SECRET', 'dev-secret-not-for-production'),
  port: Number(process.env.PORT ?? 4000),
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
};
