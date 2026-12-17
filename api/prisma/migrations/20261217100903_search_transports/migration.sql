CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Immutable, as a generated column may call nothing else; searchKeys() writes a search's words alike.
CREATE FUNCTION search_key(text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
    RETURN lower(regexp_replace(normalize($1, NFD), '[^[:alnum:]]+', '', 'g'));

-- search_key leaves no space inside a field, so the one between fields keeps a word from spanning two.
ALTER TABLE "transports" ADD COLUMN "search_text" TEXT NOT NULL GENERATED ALWAYS AS (
    search_key("id") || ' ' || search_key("vehicle_plate") || ' ' || search_key("from_location")
    || ' ' || search_key("to_location") || ' ' || search_key("driver_name")
) STORED;

-- Trigrams find a word anywhere in the text, which a B-tree cannot.
CREATE INDEX "transports_search_text_idx" ON "transports" USING GIN ("search_text" gin_trgm_ops);
