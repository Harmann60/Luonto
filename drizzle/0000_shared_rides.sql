CREATE TABLE rides (
  id TEXT PRIMARY KEY NOT NULL,
  host TEXT NOT NULL,
  trail TEXT NOT NULL,
  corridor TEXT NOT NULL,
  day TEXT NOT NULL,
  pickup TEXT NOT NULL,
  return_at TEXT NOT NULL,
  cents INTEGER NOT NULL CHECK(cents BETWEEN 1 AND 999900),
  capacity INTEGER NOT NULL CHECK(capacity BETWEEN 2 AND 8),
  UNIQUE(host, day, corridor, pickup)
);
--> statement-breakpoint
CREATE INDEX by_route ON rides(day, corridor, pickup);
--> statement-breakpoint
CREATE TABLE passengers (
  ride TEXT NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  rider TEXT NOT NULL,
  alias TEXT NOT NULL,
  PRIMARY KEY (ride, rider)
);
--> statement-breakpoint
CREATE TABLE notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ride TEXT NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  body TEXT NOT NULL,
  sent INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX ride_messages ON notes(ride, id);
