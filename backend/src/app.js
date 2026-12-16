const express = require("express");
const cors = require("cors");
const logger = require("./middleware/logger.middleware");
const errorHandler = require("./middleware/error.middleware");
const authenticate = require("./middleware/auth.middleware");

const app = express();

// public routes
const authRouter = require("./routes/auth.routes");  

// protected routes
const deviceRouter = require("./routes/device.routes");
const userRouter = require("./routes/user.routes");
const alertRouter = require("./routes/alert.routes");
const incidentRouter = require("./routes/incidents.routes");
const metricsRouter = require("./routes/metrics.routes");
const auditRouter = require("./routes/audit.routes");

//middleware
app.use(
    cors({
        origin: "http://localhost:5173"
    })
);
// 1 MB fits a full metrics batch (1000 metrics is about 150 KB; the default limit is 100 KB).
app.use(express.json({ limit: "1mb" }));
app.use(logger);

// public routes - no authentication required
app.use("/api/auth", authRouter);

// protected routes - authentication required
app.use("/api/devices", authenticate, deviceRouter);
app.use("/api/users", authenticate, userRouter);
app.use("/api/alerts", authenticate, alertRouter);
app.use("/api/incidents", authenticate, incidentRouter);
app.use("/api/metrics", authenticate, metricsRouter);
app.use("/api/audit-logs", authenticate, auditRouter);

//error handling
app.use(errorHandler);

module.exports = app;