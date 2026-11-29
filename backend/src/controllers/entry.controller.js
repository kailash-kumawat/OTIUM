import { ApiResponse, asyncHandler } from "../utils/index.js";
import * as entryService from "../services/entry.service.js";
import {
  parseEntryPagination,
  validateEntryContent,
  validateEntryId,
  validateRequestFields,
} from "../utils/entryValidation.js";

export const createEntry = asyncHandler(async (req, res) => {
  validateRequestFields(req.body, ["content"]);
  const content = validateEntryContent(req.body.content);
  const entry = await entryService.createEntry({
    content,
    userId: req.user.id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, entry, "Entry created successfully"));
});

export const listEntries = asyncHandler(async (req, res) => {
  const pagination = parseEntryPagination(req.query);
  const result = await entryService.listEntries({
    ...pagination,
    userId: req.user.id,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Entries fetched successfully"));
});

export const getEntry = asyncHandler(async (req, res) => {
  const id = validateEntryId(req.params.id);
  const entry = await entryService.getEntry({ id, userId: req.user.id });

  return res
    .status(200)
    .json(new ApiResponse(200, entry, "Entry fetched successfully"));
});

export const updateEntry = asyncHandler(async (req, res) => {
  validateRequestFields(req.body, ["content"]);
  const id = validateEntryId(req.params.id);
  const content = validateEntryContent(req.body.content);
  const entry = await entryService.updateEntry({
    id,
    content,
    userId: req.user.id,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, entry, "Entry updated successfully"));
});

export const deleteEntry = asyncHandler(async (req, res) => {
  const id = validateEntryId(req.params.id);
  const result = await entryService.deleteEntry({ id, userId: req.user.id });

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Entry deleted successfully"));
});
