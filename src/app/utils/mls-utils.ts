import {
  ConferenceId,
  ConferenceStandings,
  EspnEvent,
  EspnTeam,
  FavoriteClub,
  Match,
  MatchState,
  Scoreboard,
  ScoreboardResponse,
  StandingRow,
  StandingEntry,
  Standings,
  StandingsResponse,
  TeamRef,
} from '../models/mls.models';

export function mapTeam(team: EspnTeam | undefined): TeamRef {
  const name = team?.displayName || team?.name || 'Time não informado';
  return {
    id: team?.id ?? '',
    name,
    shortName: team?.shortDisplayName || name,
    abbreviation: team?.abbreviation ?? '',
    logo: team?.logo ?? team?.logos?.[0]?.href ?? null,
  };
}

const STATUS_PT: Record<string, string> = {
  'Full Time': 'Encerrado',
  FT: 'Encerrado',
  Scheduled: 'Agendado',
  'In Progress': 'Em andamento',
  Halftime: 'Intervalo',
  Postponed: 'Adiado',
  Canceled: 'Cancelado',
  Cancelled: 'Cancelado',
  Suspended: 'Suspenso',
  Delayed: 'Atrasado',
  'First Half': '1º tempo',
  'Second Half': '2º tempo',
  Abandoned: 'Abandonado',
};

export function statusLabel(description: string | undefined, state: MatchState): string {
  if (description && STATUS_PT[description]) return STATUS_PT[description];
  if (state === 'post') return 'Encerrado';
  if (state === 'in') return 'Em andamento';
  return 'Agendado';
}

function toScore(value: string | undefined, state: MatchState): number | null {
  if (state === 'pre' || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function mapEvent(event: EspnEvent): Match | null {
  const comp = event.competitions?.[0];
  const competitors = comp?.competitors ?? [];
  const home = competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
  const away = competitors.find((c) => c.homeAway === 'away') ?? competitors[1];
  if (!home || !away) return null;
  const type = comp?.status?.type ?? event.status?.type;
  const state: MatchState = type?.state === 'in' || type?.state === 'post' ? type.state : 'pre';
  return {
    id: event.id,
    date: event.date,
    state,
    statusText: statusLabel(type?.description ?? type?.shortDetail, state),
    clock: state === 'in' ? (comp?.status?.displayClock ?? '') : '',
    venue: comp?.venue?.fullName ?? 'Estádio não informado',
    city: comp?.venue?.address?.city ?? '',
    home: { team: mapTeam(home.team), score: toScore(home.score, state), winner: !!home.winner },
    away: { team: mapTeam(away.team), score: toScore(away.score, state), winner: !!away.winner },
    broadcasts: (comp?.broadcasts ?? []).flatMap((b) => b.names ?? []),
  };
}

export function mapScoreboard(response: ScoreboardResponse): Scoreboard {
  const matches = (response?.events ?? [])
    .map(mapEvent)
    .filter((m): m is Match => m !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
  return {
    matches,
    season: response?.season?.year ?? response?.leagues?.[0]?.season?.year ?? null,
    calendar: response?.leagues?.[0]?.calendar ?? [],
  };
}

function stat(
  entry: { stats?: { name?: string; value?: number; displayValue?: string }[] },
  name: string,
): number {
  const s = entry.stats?.find((x) => x.name === name);
  if (!s) return 0;
  if (typeof s.value === 'number') return s.value;
  const n = Number(s.displayValue);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Na entressafra a ESPN já rotula a classificação padrão com o ano da próxima temporada
 * (ex.: "2027 MLS" em dezembro de 2026), embora a tabela ainda seja a da temporada anterior.
 * Quando o ano informado é futuro e todas as franquias já jogaram a temporada completa,
 * exibimos o ano anterior.
 */
export function standingsSeason(
  response: StandingsResponse,
  currentYear = new Date().getFullYear(),
): number | null {
  const year = response?.season?.year ?? null;
  if (year === null || year <= currentYear) return year;
  const played = (response?.children ?? [])
    .flatMap((c) => c.standings?.entries ?? [])
    .map((e) => stat(e, 'gamesPlayed'));
  return played.length && played.every((g) => g >= 30) ? year - 1 : year;
}

export function mapEntries(entries: StandingEntry[]): StandingRow[] {
  const rows: StandingRow[] = entries.map((entry, index) => {
    const rank = stat(entry, 'rank') || index + 1;
    return {
      rank,
      team: mapTeam(entry.team),
      played: stat(entry, 'gamesPlayed'),
      wins: stat(entry, 'wins'),
      draws: stat(entry, 'ties'),
      losses: stat(entry, 'losses'),
      goalsFor: stat(entry, 'pointsFor'),
      goalsAgainst: stat(entry, 'pointsAgainst'),
      goalDiff: stat(entry, 'pointDifferential'),
      points: stat(entry, 'points'),
      note: entry.note?.description ?? null,
      noteColor: entry.note?.color ?? null,
    };
  });
  return rows.sort((a, b) => a.rank - b.rank);
}

export function conferenceInfo(
  name: string | undefined,
  abbreviation: string | undefined,
  index: number,
): { id: ConferenceId; name: string } {
  const n = `${name ?? ''} ${abbreviation ?? ''}`.toLowerCase();
  if (n.includes('east') || n.includes('leste')) return { id: 'east', name: 'Conferência Leste' };
  if (n.includes('west') || n.includes('oeste')) return { id: 'west', name: 'Conferência Oeste' };
  return { id: 'other', name: name || `Grupo ${index + 1}` };
}

const CONFERENCE_ORDER: Record<ConferenceId, number> = { east: 0, west: 1, other: 2 };

/** A ESPN devolve a MLS separada em Conferência Leste e Conferência Oeste. */
export function mapStandings(response: StandingsResponse): Standings {
  const conferences: ConferenceStandings[] = (response?.children ?? [])
    .map((child, index) => ({
      ...conferenceInfo(child.name, child.abbreviation, index),
      rows: mapEntries(child.standings?.entries ?? []),
    }))
    .filter((c) => c.rows.length > 0)
    .sort((a, b) => CONFERENCE_ORDER[a.id] - CONFERENCE_ORDER[b.id]);
  return {
    season: standingsSeason(response),
    rows: conferences.flatMap((c) => c.rows),
    conferences,
  };
}

export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('pt-BR');
}

export function involvesTeam(match: Match, teamId: string): boolean {
  return !teamId || match.home.team.id === teamId || match.away.team.id === teamId;
}

export function filterMatches(
  matches: Match[],
  teamId: string,
  state: string,
  term: string,
): Match[] {
  const q = normalize(term);
  return matches.filter((m) => {
    if (!involvesTeam(m, teamId)) return false;
    if (state && m.state !== state) return false;
    if (q && !normalize(`${m.home.team.name} ${m.away.team.name} ${m.venue} ${m.city}`).includes(q))
      return false;
    return true;
  });
}

export function filterStandings(rows: StandingRow[], term: string): StandingRow[] {
  const q = normalize(term);
  if (!q) return rows;
  return rows.filter((r) => normalize(`${r.team.name} ${r.team.abbreviation}`).includes(q));
}

export function teamsFrom(matches: Match[], rows: StandingRow[]): TeamRef[] {
  const map = new Map<string, TeamRef>();
  for (const r of rows) if (r.team.id) map.set(r.team.id, r.team);
  for (const m of matches) {
    if (m.home.team.id && !map.has(m.home.team.id)) map.set(m.home.team.id, m.home.team);
    if (m.away.team.id && !map.has(m.away.team.id)) map.set(m.away.team.id, m.away.team);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/** Converte yyyy-mm-dd (input date) para o formato AAAAMMDD aceito pela ESPN. */
export function toEspnDate(value: string): string | null {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[1]}${m[2]}${m[3]}` : null;
}

export function scoreText(match: Match): string {
  if (match.home.score === null || match.away.score === null) return 'x';
  return `${match.home.score} x ${match.away.score}`;
}

export function goalDiffText(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

export type Zone = 'playoffs' | 'wild-card';

/**
 * Zonas da MLS por conferência: 1º ao 7º classificados direto para a primeira rodada
 * dos playoffs (melhor de 3) e 8º e 9º disputam o Wild Card.
 * Quando a ESPN informa a zona na própria linha (note), ela tem prioridade.
 */
export function zoneFor(rank: number, _total: number, note?: string | null): Zone | null {
  const n = (note ?? '').toLowerCase();
  if (n) {
    if (n.includes('wild card')) return 'wild-card';
    if (n.includes('playoff')) return 'playoffs';
    return null;
  }
  if (rank <= 7) return 'playoffs';
  if (rank <= 9) return 'wild-card';
  return null;
}

export function zoneLabel(zone: Zone | null): string {
  if (zone === 'playoffs') return 'Playoffs da MLS Cup (1ª rodada)';
  if (zone === 'wild-card') return 'Wild Card dos playoffs';
  return '';
}

export function isFavoriteClub(value: unknown): value is FavoriteClub {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as FavoriteClub).id === 'string' &&
    typeof (value as FavoriteClub).name === 'string'
  );
}

export function summarizeTeam(
  matches: Match[],
  teamId: string,
): { played: number; wins: number; draws: number; losses: number } {
  let played = 0;
  let wins = 0;
  let draws = 0;
  let losses = 0;
  for (const m of matches) {
    if (
      m.state !== 'post' ||
      !involvesTeam(m, teamId) ||
      m.home.score === null ||
      m.away.score === null
    )
      continue;
    played++;
    const isHome = m.home.team.id === teamId;
    const own = isHome ? m.home.score : m.away.score;
    const other = isHome ? m.away.score : m.home.score;
    if (own > other) wins++;
    else if (own === other) draws++;
    else losses++;
  }
  return { played, wins, draws, losses };
}
