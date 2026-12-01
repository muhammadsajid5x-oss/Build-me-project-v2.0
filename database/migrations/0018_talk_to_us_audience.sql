UPDATE "talk_to_us_requests"
SET "audience" = CASE
  WHEN "audience" = 'individual' THEN 'founder'
  WHEN "audience" = 'business' THEN 'organization'
  ELSE "audience"
END
WHERE "audience" IN ('individual', 'business');