import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { createServer } from "http";
import { Server as SocketServer } from "socket.io";
import swaggerUi from "swagger-ui-express";
import path from "path";
import { config } from "./config";
import { logger } from "./config/logger";
import { swaggerSpec } from "./config/swagger";
import { errorHandler } from "./middlewares/errorHandler";
import { healthRouter } from "./routes/health";
import { authRouter } from "./routes/auth";
import { dashboardRouter } from "./routes/dashboard";
import { memberRouter } from "./routes/members";
import { membershipRouter } from "./routes/memberships";
import { attendanceRouter } from "./routes/attendance";
import { trainerRouter } from "./routes/trainers";
import { gymClassRouter } from "./routes/gymClasses";
import { storeRouter } from "./routes/store";
import { inventoryRouter } from "./routes/inventory";
import { procurementRouter } from "./routes/procurement";
import { accountingRouter } from "./routes/accounting";
import { crmRouter } from "./routes/crm";
import { ecommerceRouter } from "./routes/ecommerce";
import { v1Router } from "./routes/v1";
import { aiRouter } from "./routes/ai";
import { tenantRouter } from "./routes/tenant";
import { securityRouter } from "./routes/security";

const app = express();
const httpServer = createServer(app);

const io = new SocketServer(httpServer, {
  cors: {
    origin: config.cors.origin,
    credentials: true,
  },
});

app.set("io", io);

app.use(helmet());
app.use(
  cors({
    origin: config.cors.origin,
    credentials: true,
  }),
);
app.use(compression());
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: "Too many requests, please try again later.",
});
app.use(limiter);

app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));

if (config.swagger.enabled) {
  app.use(
    `${config.apiPrefix}/docs`,
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      explorer: true,
      customCss: ".swagger-ui .topbar { display: none }",
      customSiteTitle: "GymERP Pro API Docs",
    }),
  );
  logger.info(`Swagger docs available at http://localhost:${config.port}${config.apiPrefix}/docs`);
}

app.use(`${config.apiPrefix}/health`, healthRouter);
app.use(`${config.apiPrefix}/auth`, authRouter);
app.use(`${config.apiPrefix}/dashboard`, dashboardRouter);
app.use(`${config.apiPrefix}/members`, memberRouter);
app.use(`${config.apiPrefix}/memberships`, membershipRouter);
app.use(`${config.apiPrefix}/attendance`, attendanceRouter);
app.use(`${config.apiPrefix}/trainers`, trainerRouter);
app.use(`${config.apiPrefix}/classes`, gymClassRouter);
app.use(`${config.apiPrefix}/store`, storeRouter);
app.use(`${config.apiPrefix}/inventory`, inventoryRouter);
app.use(`${config.apiPrefix}/procurement`, procurementRouter);
app.use(`${config.apiPrefix}/accounting`, accountingRouter);
app.use(`${config.apiPrefix}/crm`, crmRouter);
app.use(`${config.apiPrefix}/shop`, ecommerceRouter);

app.use(`${config.apiPrefix}/v1`, v1Router);
app.use(`${config.apiPrefix}/ai`, aiRouter);
app.use(`${config.apiPrefix}/tenant`, tenantRouter);
app.use(`${config.apiPrefix}/security`, securityRouter);

app.use(errorHandler);

io.on("connection", (socket) => {
  logger.info(`Socket connected: ${socket.id}`);

  socket.on("join:notifications", (userId: string) => {
    socket.join(`user:${userId}`);
  });

  socket.on("disconnect", () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
});

httpServer.listen(config.port, () => {
  logger.info(`Server running on port ${config.port}`);
  logger.info(`Environment: ${config.nodeEnv}`);
  logger.info(`API: http://localhost:${config.port}${config.apiPrefix}`);
});

export { app, httpServer, io };
