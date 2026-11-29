import { Router } from "express";
import {
  createEntry,
  deleteEntry,
  getEntry,
  listEntries,
  updateEntry,
} from "../controllers/entry.controller.js";
import { verifyJwt } from "../middlewares/user.middleware.js";

const router = Router();

router.route("/").post(verifyJwt, createEntry).get(verifyJwt, listEntries);
router
  .route("/:id")
  .get(verifyJwt, getEntry)
  .patch(verifyJwt, updateEntry)
  .delete(verifyJwt, deleteEntry);

export default router;
