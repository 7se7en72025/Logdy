-- Initial migration: create logs table
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS logs (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  level varchar(10) NOT NULL,
  message text NOT NULL,
  service varchar(100),
  metadata jsonb,
  created_at timestamptz DEFAULT now() NOT NULL
);
