// Operational error with an HTTP status. Its message is safe to show to clients.
export default class AppError extends Error {
  constructor(message, status = 400, extra = {}) {
    super(message);
    this.status = status;
    this.isOperational = true;
    this.extra = extra;
  }
}
