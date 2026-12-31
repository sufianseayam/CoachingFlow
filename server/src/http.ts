import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
  } else if (error instanceof ZodError || error?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Check the submitted fields and try again." });
  } else if (error?.status === 413) {
    res.status(413).json({ error: "Request too large." });
  } else {
    res.status(500).json({ error: "Unable to complete this request. Please retry." });
  }
};
