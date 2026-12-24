import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { config } from "./src/config/env.config.js";
import { errorHandler } from "./src/middlewares/error.middleware.js";
import { verifyRequestOrigin } from "./src/middlewares/origin.middleware.js";

const app = express();

app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  }),
);

app.use(
  express.json({
    limit: "128kb",
  }),
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "16kb",
  }),
);

app.use(cookieParser());
app.use(verifyRequestOrigin);
app.use(express.static("public"));

import { entryRoutes, userRoutes } from "./src/routes/index.js";

app.use("/api/v1/users", userRoutes);
app.use("/api/v1/entries", entryRoutes);

app.use(errorHandler);

export default app;
