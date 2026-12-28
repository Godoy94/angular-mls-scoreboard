export interface EspnTeam {
  id: string;
  displayName?: string;
  shortDisplayName?: string;
  name?: string;
  abbreviation?: string;
  logo?: string;
  logos?: { href: string }[];
  color?: string;
}

export interface EspnCompetitor {
  homeAway?: 'home' | 'away';
  score?: string;
  winner?: boolean;
  form?: string;
  team: EspnTeam;
}

export interface EspnStatusType {
  state?: 'pre' | 'in' | 'post';
  completed?: boolean;
  description?: string;
  detail?: string;
  shortDetail?: string;
  name?: string;
}

export interface EspnEvent {
  id: string;
  date: string;
  name?: string;
  shortName?: string;
  week?: { number?: number };
  competitions?: {
    status?: { displayClock?: string; type?: EspnStatusType };
    venue?: { fullName?: string; address?: { city?: string } };
    competitors?: EspnCompetitor[];
    broadcasts?: { names?: string[] }[];
  }[];
  status?: { type?: EspnStatusType };
}

export interface ScoreboardResponse {
  events?: EspnEvent[];
  season?: { year?: number };
  leagues?: { season?: { year?: number }; calendar?: string[] }[];
  day?: { date?: string };
}

export interface StandingEntry {
  team: EspnTeam;
  note?: { description?: string; color?: string; rank?: number };
  stats?: { name?: string; value?: number; displayValue?: string }[];
}

export interface StandingsResponse {
  season?: { year?: number };
  children?: {
    name?: string;
    abbreviation?: string;
    standings?: { entries?: StandingEntry[]; seasonDisplayName?: string };
  }[];
}

export type MatchState = 'pre' | 'in' | 'post';

export interface TeamRef {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  logo: string | null;
}

export interface MatchSide {
  team: TeamRef;
  score: number | null;
  winner: boolean;
}

export interface Match {
  id: string;
  date: string;
  state: MatchState;
  statusText: string;
  clock: string;
  venue: string;
  city: string;
  home: MatchSide;
  away: MatchSide;
  broadcasts: string[];
}

export interface Scoreboard {
  matches: Match[];
  season: number | null;
  calendar: string[];
}

export interface StandingRow {
  rank: number;
  team: TeamRef;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  note: string | null;
  noteColor: string | null;
}

export type ConferenceId = 'east' | 'west' | 'other';

export interface ConferenceStandings {
  id: ConferenceId;
  name: string;
  rows: StandingRow[];
}

export interface Standings {
  season: number | null;
  /** Todas as franquias, das duas conferências. */
  rows: StandingRow[];
  conferences: ConferenceStandings[];
}

export interface FavoriteClub {
  id: string;
  name: string;
}
