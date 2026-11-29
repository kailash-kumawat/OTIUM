-- Entry.embedding was previously declared as vector[1536], which PostgreSQL
-- stored as an array of vector values (vector[]), not one 1536-dimensional
-- pgvector value. This guarded replacement is safe only while Entry is empty.
DO $migration$
BEGIN
    LOCK TABLE public."Entry" IN ACCESS EXCLUSIVE MODE;

    IF EXISTS (SELECT 1 FROM public."Entry") THEN
        RAISE EXCEPTION 'Entry alignment migration requires an empty Entry table';
    END IF;

    ALTER TABLE public."Entry" DROP COLUMN "embedding";
    ALTER TABLE public."Entry" ADD COLUMN "embedding" vector(1536);
    ALTER TABLE public."Entry" ALTER COLUMN "deleted_at" DROP NOT NULL;
    ALTER TABLE public."Entry"
        ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
END
$migration$;
