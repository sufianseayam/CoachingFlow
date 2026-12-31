CREATE TABLE subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id uuid NOT NULL REFERENCES coaching_centers(id),
  name text NOT NULL CHECK (btrim(name) <> ''),
  UNIQUE (center_id, id)
);
CREATE UNIQUE INDEX subject_name ON subjects(center_id,lower(name));

CREATE TABLE batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id uuid NOT NULL REFERENCES coaching_centers(id),
  subject_id uuid NOT NULL,
  name text NOT NULL CHECK (btrim(name) <> ''),
  capacity integer NOT NULL CHECK (capacity > 0),
  monthly_fee numeric(12,2) NOT NULL CHECK (monthly_fee >= 0 AND monthly_fee <> 'NaN'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (center_id, id),
  FOREIGN KEY (center_id, subject_id) REFERENCES subjects(center_id, id)
);
CREATE UNIQUE INDEX batch_name ON batches(center_id,lower(name));

CREATE TABLE batch_teachers (
  center_id uuid NOT NULL,
  batch_id uuid NOT NULL,
  teacher_id uuid NOT NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (center_id, batch_id, teacher_id),
  FOREIGN KEY (center_id, batch_id) REFERENCES batches(center_id, id),
  FOREIGN KEY (center_id, teacher_id) REFERENCES memberships(center_id, user_id)
);

CREATE TABLE enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id uuid NOT NULL,
  batch_id uuid NOT NULL,
  student_id uuid NOT NULL,
  enrolled_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  withdrawn_at timestamptz CHECK (withdrawn_at >= enrolled_at),
  UNIQUE (center_id, id),
  FOREIGN KEY (center_id, batch_id) REFERENCES batches(center_id, id),
  FOREIGN KEY (center_id, student_id) REFERENCES students(center_id, id)
);
CREATE UNIQUE INDEX active_batch_student ON enrollments(center_id,batch_id,student_id)
  WHERE withdrawn_at IS NULL;
CREATE INDEX active_student_batches ON enrollments(center_id,student_id) WHERE withdrawn_at IS NULL;
