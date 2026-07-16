import "dotenv/config";
import cors from "cors";
import express from "express";
import path from "path";
import { env, validateEnv } from "./src/config/env.js";
import { connectDatabase } from "./src/database/connection.js";
import { errorHandler, notFound } from "./src/middleware/errorHandler.js";
import routes from "./src/routes/index.js";
import { ensureAdmin } from "./src/services/authService.js";

validateEnv();
const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: [env.clientUrl, env.adminUrl], credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(path.join(process.cwd(), "Uploads")));
app.get("/api/health", (_req, res) => res.json({ success: true, message: "AgriBridge API is healthy" }));
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

connectDatabase().then(ensureAdmin).then(() => app.listen(env.port, () => console.log(`AgriBridge API running on port ${env.port}`))).catch((error) => { console.error("Failed to start API", error); process.exit(1); });
