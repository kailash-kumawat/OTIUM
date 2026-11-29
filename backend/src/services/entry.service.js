import { prisma } from "../db/index.js";
import { ApiError } from "../utils/ApiError.js";

const entrySelect = {
  id: true,
  content: true,
  created_at: true,
  updated_at: true,
};

const notFoundError = () => new ApiError(404, "Entry not found");

export const createEntry = async ({ content, userId }) =>
  prisma.entry.create({
    data: {
      content,
      userId,
      deleted_at: null,
    },
    select: entrySelect,
  });

export const listEntries = async ({ userId, page, limit, skip }) => {
  const where = { userId, deleted_at: null };
  const [totalItems, entries] = await Promise.all([
    prisma.entry.count({ where }),
    prisma.entry.findMany({
      where,
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      skip,
      take: limit,
      select: entrySelect,
    }),
  ]);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    entries,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};

export const getEntry = async ({ id, userId }) => {
  const entry = await prisma.entry.findFirst({
    where: { id, userId, deleted_at: null },
    select: entrySelect,
  });

  if (!entry) {
    throw notFoundError();
  }

  return entry;
};

export const updateEntry = async ({ id, userId, content }) =>
  prisma.$transaction(async (tx) => {
    const where = { id, userId, deleted_at: null };
    const existingEntry = await tx.entry.findFirst({
      where,
      select: { id: true, content: true },
    });

    if (!existingEntry) {
      throw notFoundError();
    }

    if (existingEntry.content !== content) {
      const updateResult = await tx.entry.updateMany({
        where,
        data: { content, updated_at: new Date() },
      });

      if (updateResult.count !== 1) {
        throw notFoundError();
      }

      const clearedEmbeddings = await tx.$executeRaw`
        UPDATE "Entry"
        SET embedding = NULL
        WHERE id = ${id}
          AND "userId" = ${userId}
          AND deleted_at IS NULL
      `;

      if (clearedEmbeddings !== 1) {
        throw notFoundError();
      }
    }

    const updatedEntry = await tx.entry.findFirst({ where, select: entrySelect });
    if (!updatedEntry) {
      throw notFoundError();
    }

    return updatedEntry;
  });

export const deleteEntry = async ({ id, userId }) => {
  const deletedAt = new Date();
  const result = await prisma.entry.updateMany({
    where: { id, userId, deleted_at: null },
    data: { deleted_at: deletedAt, updated_at: deletedAt },
  });

  if (result.count !== 1) {
    throw notFoundError();
  }

  return { id, deleted_at: deletedAt };
};
