/** An error with an HTTP status and a message that is safe to show the user. */
export class HttpError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.expose = true;
    this.field = field;
  }
}

export const badRequest = (message, field) => new HttpError(400, message, field);
