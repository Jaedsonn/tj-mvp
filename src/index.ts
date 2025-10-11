import express, { Request, Response, NextFunction } from "express";
import * as dotenv from "dotenv";
import chatRouter from "./routes/chat";
import { rateLimit } from "express-rate-limit";
import { testConnection, closePool } from "./config/database";
import { initializeDatabase } from "./models/database";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again after 15 minutes",
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req: Request, res: Response, next: NextFunction) => {
    res.status(429).json({
      message: "Too many requests, please try again later.",
      retryAfter: req.rateLimit?.resetTime, // Provides a useful retry time
    });
  },
});

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.sendStatus(200);
  } else {
    next();
  }
});

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    version: "1.0.0",
  });
});

app.use("/api/chat", chatRouter);

app.get("/", (req, res) => {
  res.json({
    message: "Chatbot de Tomada de Decisão - API Backend",
    version: "1.0.0",
    endpoints: {
      health: "/health",
      chat: "/api/chat",
      status: "/api/chat/status/:sessionId",
    },
    documentation: "Acesse /api/chat para interagir com o chatbot",
  });
});

app.use("*", (req, res) => {
  res.status(404).json({
    error: "Endpoint não encontrado",
    message: `A rota ${req.method} ${req.originalUrl} não existe`,
    availableEndpoints: [
      "GET /",
      "GET /health",
      "POST /api/chat",
      "GET /api/chat/status/:sessionId",
    ],
  });
});

app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error("Erro global capturado:", err);

    res.status(500).json({
      error: "Erro interno do servidor",
      message:
        process.env.NODE_ENV === "development"
          ? err.message
          : "Algo deu errado",
    });
  }
);

/**
 * Initialize database and start server
 */
async function startServer() {
  try {
    // Test database connection
    console.log("🔍 Testing database connection...");
    const dbConnected = await testConnection();

    if (!dbConnected) {
      throw new Error("Database connection failed");
    }

    // Initialize database schema
    await initializeDatabase();

    // Start the server
    app.listen(PORT, () => {
      console.log(`🚀 Servidor iniciado na porta ${PORT}`);
      console.log(`📍 URL: http://localhost:${PORT}`);
      console.log(`🏥 Health check: http://localhost:${PORT}/health`);
      console.log(`💬 Chat API: http://localhost:${PORT}/api/chat`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || "development"}`);

      if (!process.env.GOOGLE_API_KEY) {
        console.warn(
          "⚠️  AVISO: GOOGLE_API_KEY não encontrada. Certifique-se de configurar o arquivo .env"
        );
      } else {
        console.log("✅ Variáveis de ambiente carregadas com sucesso");
      }
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

// Start the server
startServer();

process.on("SIGTERM", async () => {
  console.log("🛑 Recebido SIGTERM, desligando servidor graciosamente...");
  await closePool();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("🛑 Recebido SIGINT, desligando servidor graciosamente...");
  await closePool();
  process.exit(0);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});
