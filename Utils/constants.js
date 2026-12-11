
export const HTTP_STATUS = Object.freeze({
    OK: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    SERVICE_UNAVAILABLE: 503,
    INTERNAL_SERVER_ERROR: 500
});

export const ERROR_MESSAGES = Object.freeze({
    BAD_REQUEST: "Bad request",
    UNAUTHORIZED: "You are not authorized",
    FORBIDDEN: "Access denied",
    NOT_FOUND: "Resource not found",
    INTERNAL_SERVER_ERROR: "Something went wrong. Please try again later."
});
