import express from "express";
import { readConfig } from "./config/env.js";

const { API_PORT } = readConfig(process.env);
const app = express();
app.disable("x-powered-by");
app.listen(API_PORT, "127.0.0.1", () => {
  console.log(`CoachingFlow API listening on http://127.0.0.1:${API_PORT}`);
});
