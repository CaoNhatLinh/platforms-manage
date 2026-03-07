abstract class RetryableError extends Error {
  constructor(
    message: string,
    public readonly retryable = false,
    public readonly retryAfter?: number
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

class TransientNetworkError extends RetryableError {
  constructor(message: string, retryAfter = 1000) {
    super(message, true, retryAfter);
  }
}

class TransientTimeoutError extends RetryableError {
  constructor(message: string, retryAfter = 2000) {
    super(message, true, retryAfter);
  }
}

class TransientServerError extends RetryableError {
  constructor(message: string, retryAfter = 5000) {
    super(message, true, retryAfter);
  }
}

class PermanentAuthError extends RetryableError {
  constructor(message: string) {
    super(message, false);
  }
}

class PermanentValidationError extends RetryableError {
  constructor(message: string) {
    super(message, false);
  }
}

class PermanentPermissionError extends RetryableError {
  constructor(message: string) {
    super(message, false);
  }
}

export {
  PermanentAuthError,
  PermanentPermissionError,
  PermanentValidationError,
  RetryableError,
  TransientNetworkError,
  TransientServerError,
  TransientTimeoutError,
};
