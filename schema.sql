-- Create Contact table in Supabase
CREATE TABLE IF NOT EXISTS "Contact" (
  "id" SERIAL PRIMARY KEY,
  "phoneNumber" VARCHAR(50),
  "email" VARCHAR(255),
  "linkedId" INTEGER REFERENCES "Contact"("id"),
  "linkPrecedence" VARCHAR(20) NOT NULL CHECK ("linkPrecedence" IN ('primary', 'secondary')),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "deletedAt" TIMESTAMP WITH TIME ZONE
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_contact_email ON "Contact"("email") WHERE "deletedAt" IS NULL;
CREATE INDEX IF NOT EXISTS idx_contact_phone ON "Contact"("phoneNumber") WHERE "deletedAt" IS NULL;
CREATE INDEX IF NOT EXISTS idx_contact_linkedid ON "Contact"("linkedId") WHERE "deletedAt" IS NULL;
CREATE INDEX IF NOT EXISTS idx_contact_precedence ON "Contact"("linkPrecedence") WHERE "deletedAt" IS NULL;

-- Enable Row Level Security (optional but recommended)
ALTER TABLE "Contact" ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations (adjust based on your security needs)
CREATE POLICY "Allow all operations" ON "Contact"
  FOR ALL
  USING (true)
  WITH CHECK (true);
