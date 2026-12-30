-- Enqueue future inquiries in the same transaction as the existing D1 insert.
-- No historical backfill. Store only the reference and delivery bookkeeping.
CREATE TABLE google_form_delivery (
  inquiry_id TEXT PRIMARY KEY NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','confirmed','review')),
  attempts INTEGER NOT NULL DEFAULT 0,
  due INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  result TEXT
);
CREATE INDEX google_form_due ON google_form_delivery(state, due);
CREATE TRIGGER enqueue_google_form AFTER INSERT ON inquiries
BEGIN
  INSERT INTO google_form_delivery(inquiry_id,due,updated)
  VALUES(NEW.id, NEW.created, NEW.created);
END;
