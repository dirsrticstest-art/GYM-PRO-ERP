import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "5000", 10),
  apiPrefix: process.env.API_PREFIX || "/api",
  jwt: {
    secret: process.env.JWT_SECRET || "default-secret-change-me",
    refreshSecret: process.env.JWT_REFRESH_SECRET || "default-refresh-secret-change-me",
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  },
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
  },
  swagger: {
    enabled: process.env.SWAGGER_ENABLED === "true",
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10),
    max: parseInt(process.env.RATE_LIMIT_MAX || "100", 10),
  },
  log: {
    level: process.env.LOG_LEVEL || "debug",
  },
  database: {
    url: process.env.DATABASE_URL || "file:./dev.db",
  },
} as const;
