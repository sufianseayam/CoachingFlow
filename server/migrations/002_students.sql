CREATE TABLE students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id uuid NOT NULL REFERENCES coaching_centers(id),
  code text NOT NULL CHECK (code = upper(btrim(code)) AND code <> ''),
  name text NOT NULL CHECK (btrim(name) <> ''),
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (center_id, id),
  UNIQUE (center_id, code),
  UNIQUE (center_id, user_id),
  FOREIGN KEY (center_id, user_id) REFERENCES memberships(center_id, user_id)
);
CREATE INDEX students_directory ON students(center_id, name, id);

ALTER TABLE invitations
  ADD COLUMN student_id uuid,
  ADD COLUMN superseded_at timestamptz,
  ADD FOREIGN KEY (center_id, student_id) REFERENCES students(center_id, id),
  ADD CHECK ((role = 'student') = (student_id IS NOT NULL));
