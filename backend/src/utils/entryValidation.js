import { ApiError } from "./ApiError.js";

export const MAX_ENTRY_CONTENT_BYTES = 10_000;
export const DEFAULT_ENTRY_PAGE_SIZE = 20;
export const MAX_ENTRY_PAGE_SIZE = 100;
export const MAX_ENTRY_OFFSET = 10_000;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const validateRequestFields = (body, allowedFields) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "Request body must be a JSON object");
  }

  if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
    throw new ApiError(400, "Request contains unexpected fields");
  }
};

export const validateEntryContent = (content) => {
  if (typeof content !== "string") {
    throw new ApiError(400, "Content must be a string");
  }

  if (content.trim().length === 0) {
    throw new ApiError(400, "Content cannot be empty or whitespace only");
  }

  if (Buffer.byteLength(content, "utf8") > MAX_ENTRY_CONTENT_BYTES) {
    throw new ApiError(
      413,
      `Content must not exceed ${MAX_ENTRY_CONTENT_BYTES} UTF-8 bytes`,
    );
  }

  return content;
};

export const validateEntryId = (id) => {
  if (typeof id !== "string" || !uuidPattern.test(id)) {
    throw new ApiError(400, "Entry ID must be a valid UUID");
  }

  return id;
};

const parsePositiveInteger = (value, name, defaultValue) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    throw new ApiError(400, `${name} must be a positive integer`);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw new ApiError(400, `${name} is out of range`);
  }

  return parsed;
};

export const parseEntryPagination = (query) => {
  const allowedFields = ["page", "limit"];
  if (Object.keys(query).some((field) => !allowedFields.includes(field))) {
    throw new ApiError(400, "Query contains unexpected fields");
  }

  const page = parsePositiveInteger(query.page, "page", 1);
  const limit = parsePositiveInteger(
    query.limit,
    "limit",
    DEFAULT_ENTRY_PAGE_SIZE,
  );

  if (limit > MAX_ENTRY_PAGE_SIZE) {
    throw new ApiError(400, `limit cannot exceed ${MAX_ENTRY_PAGE_SIZE}`);
  }

  if ((page - 1) * limit > MAX_ENTRY_OFFSET) {
    throw new ApiError(400, "Requested page is out of range");
  }

  return { page, limit, skip: (page - 1) * limit };
};
