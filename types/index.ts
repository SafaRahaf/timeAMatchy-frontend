import type { AvailabilityItem } from "@/components/AvailabilityForm";

export type Person = {
  _id: string;
  username: string;
  displayName: string;
  role: string;
  timeZone: string;
  shareCode: string;
};

export type Connection = {
  _id: string;
  requester: Person;
  recipient: Person;
};

export type TimeRequest = {
  _id: string;
  from?: Person;
  kind?: "suggestion" | "reschedule";
  startAt: string;
  endAt: string;
  note: string;
};

export type Group = {
  _id: string;
  name: string;
  inviteCode: string;
  owner: Person;
  members: Person[];
};

export type Dashboard = {
  user: Person;
  availability: AvailabilityItem[];
  connections: Connection[];
  incomingConnections: Array<{ _id: string; requester: Person }>;
  outgoingConnections: Array<{ _id: string; recipient: Person }>;
  incomingTimeRequests: TimeRequest[];
  groups: Group[];
};

export type AuthResponse = { token: string; user: Person };
export type Slot = { startAt: string; endAt: string };
export type MatchResponse = { otherUser: Person; matches: Slot[] };
export type GroupMatches = { matches: Slot[]; missingAvailability: string[] };
export type ConnectionSchedules = {
  otherUser: Person;
  availability: AvailabilityItem[];
  myAvailability: AvailabilityItem[];
  matches: Slot[];
};
export type SearchPerson = Omit<Person, "shareCode"> & {
  connectionStatus: "connected" | "incoming" | "outgoing" | null;
};
export type Tab = "home" | "schedule" | "people" | "groups";
