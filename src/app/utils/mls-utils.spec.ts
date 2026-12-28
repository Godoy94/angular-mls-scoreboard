import {
  emptyScoreboardFixture,
  scoreboardFixture,
  standingsFixture,
} from '../testing/mls-fixtures';
import {
  filterMatches,
  conferenceInfo,
  filterStandings,
  formatDateTime,
  goalDiffText,
  isFavoriteClub,
  mapScoreboard,
  mapStandings,
  standingsSeason,
  mapTeam,
  normalize,
  scoreText,
  statusLabel,
  summarizeTeam,
  teamsFrom,
  zoneLabel,
  toEspnDate,
  zoneFor,
} from './mls-utils';

describe('mls-utils', () => {
  const board = mapScoreboard(scoreboardFixture);
  const table = mapStandings(standingsFixture);

  it('mapeia times com logo direto ou em logos', () => {
    expect(mapTeam({ id: '1', displayName: 'Bahia', logo: 'a.png' }).logo).toBe('a.png');
    expect(mapTeam({ id: '2', displayName: 'Vitória', logos: [{ href: 'b.png' }] }).logo).toBe(
      'b.png',
    );
    expect(mapTeam(undefined).name).toBe('Time não informado');
  });

  it('traduz status dos jogos', () => {
    expect(statusLabel('Full Time', 'post')).toBe('Encerrado');
    expect(statusLabel('Scheduled', 'pre')).toBe('Agendado');
    expect(statusLabel('Halftime', 'in')).toBe('Intervalo');
    expect(statusLabel(undefined, 'in')).toBe('Em andamento');
    expect(statusLabel('Outro', 'pre')).toBe('Agendado');
  });

  it('mapeia o placar com mandante, visitante e situação', () => {
    expect(board.matches).toHaveLength(4);
    expect(board.season).toBe(2026);
    const first = board.matches[0];
    expect(first.home.team.name).toBe('Napoli');
    expect(first.away.team.name).toBe('São Paulo');
    expect(first.statusText).toBe('Encerrado');
    expect(first.venue).toBe('Arena da Baixada');
    const live = board.matches.find((m) => m.id === '3')!;
    expect(live.state).toBe('in');
    expect(live.clock).toBe("67'");
    const scheduled = board.matches.find((m) => m.id === '4')!;
    expect(scheduled.home.score).toBeNull();
    expect(scoreText(scheduled)).toBe('x');
    expect(scoreText(first)).toBe('1 x 1');
  });

  it('ignora eventos sem times e respostas vazias', () => {
    expect(mapScoreboard(emptyScoreboardFixture).matches).toEqual([]);
    expect(mapScoreboard({}).matches).toEqual([]);
    expect(
      mapScoreboard({
        events: [{ id: 'x', date: '2026-01-01', competitions: [{ competitors: [] }] }],
      }).matches,
    ).toEqual([]);
  });

  it('mapeia a classificação separada por conferência, Leste primeiro', () => {
    expect(table.conferences.map((c) => c.name)).toEqual([
      'Conferência Leste',
      'Conferência Oeste',
    ]);
    expect(table.conferences[0].rows.map((r) => r.team.name)).toEqual([
      'Nashville SC',
      'Inter Miami CF',
      'New England Revolution',
    ]);
    expect(table.conferences[1].rows.map((r) => r.rank)).toEqual([1, 8, 13]);
    expect(table.rows).toHaveLength(6);
    expect(table.rows[0].points).toBe(77);
    expect(table.rows[0].goalDiff).toBe(37);
    expect(table.season).toBe(2026);
    expect(mapStandings({}).rows).toEqual([]);
    expect(mapStandings({}).conferences).toEqual([]);
  });

  it('identifica conferências pelo nome ou sigla', () => {
    expect(conferenceInfo('Eastern Conference', undefined, 0).id).toBe('east');
    expect(conferenceInfo(undefined, 'West', 1).id).toBe('west');
    expect(conferenceInfo('Grupo único', undefined, 2)).toEqual({
      id: 'other',
      name: 'Grupo único',
    });
    expect(conferenceInfo(undefined, undefined, 2).name).toBe('Grupo 3');
  });

  it('normaliza texto e filtra jogos', () => {
    expect(normalize('  São  Paulo ')).toBe('sao paulo');
    expect(filterMatches(board.matches, '', '', '')).toHaveLength(4);
    expect(filterMatches(board.matches, '819', '', '')).toHaveLength(2);
    expect(filterMatches(board.matches, '', 'in', '')).toHaveLength(1);
    expect(filterMatches(board.matches, '', 'pre', '')).toHaveLength(1);
    expect(filterMatches(board.matches, '', '', 'curitiba')).toHaveLength(1);
    expect(filterMatches(board.matches, '', '', 'sao paulo')).toHaveLength(2);
  });

  it('filtra a classificação e lista times', () => {
    expect(filterStandings(table.rows, 'miami')).toHaveLength(1);
    expect(filterStandings(table.rows, '')).toHaveLength(6);
    const teams = teamsFrom(board.matches, table.rows);
    expect(teams.map((t) => t.name)).toContain('Corinthians');
    expect(teams.map((t) => t.name)).toContain('Como');
    expect(new Set(teams.map((t) => t.id)).size).toBe(teams.length);
  });

  it('formata datas, converte data da ESPN e saldo', () => {
    expect(formatDateTime('2026-12-03T00:30Z')).toContain('21:30');
    expect(formatDateTime('invalida')).toBe('invalida');
    expect(toEspnDate('2026-04-05')).toBe('20260405');
    expect(toEspnDate('05/04/2026')).toBeNull();
    expect(goalDiffText(43)).toBe('+43');
    expect(goalDiffText(-5)).toBe('-5');
    expect(goalDiffText(0)).toBe('0');
  });

  it('define zonas de playoffs da MLS', () => {
    expect(zoneFor(1, 15)).toBe('playoffs');
    expect(zoneFor(7, 15)).toBe('playoffs');
    expect(zoneFor(8, 15)).toBe('wild-card');
    expect(zoneFor(9, 15)).toBe('wild-card');
    expect(zoneFor(10, 15)).toBeNull();
    expect(zoneFor(9, 15, 'Qualifies for MLS Cup Playoffs - Wild Card Matches')).toBe('wild-card');
    expect(zoneFor(9, 15, 'Qualifies for MLS Cup Playoffs - Round One Best-of-3 series')).toBe(
      'playoffs',
    );
    expect(zoneFor(1, 15, 'Eliminated')).toBeNull();
    expect(zoneLabel('playoffs')).toContain('Playoffs');
    expect(zoneLabel('wild-card')).toContain('Wild Card');
    expect(zoneLabel(null)).toBe('');
  });

  it('resume o desempenho de um time e valida favorito salvo', () => {
    expect(summarizeTeam(board.matches, '819')).toEqual({
      played: 1,
      wins: 1,
      draws: 0,
      losses: 0,
    });
    expect(summarizeTeam(board.matches, '3458')).toEqual({
      played: 1,
      wins: 0,
      draws: 1,
      losses: 0,
    });
    expect(summarizeTeam(board.matches, '9318')).toEqual({
      played: 1,
      wins: 0,
      draws: 0,
      losses: 1,
    });
    expect(isFavoriteClub({ id: '1', name: 'x' })).toBe(true);
    expect(isFavoriteClub({ id: 1 })).toBe(false);
    expect(isFavoriteClub(null)).toBe(false);
  });

  it('corrige o ano da classificação na entressafra', () => {
    const full = {
      season: { year: 2027 },
      children: [
        {
          name: 'Eastern Conference',
          standings: {
            entries: [{ team: { id: '1' }, stats: [{ name: 'gamesPlayed', value: 34 }] }],
          },
        },
      ],
    };
    expect(standingsSeason(full, 2026)).toBe(2026);
    expect(standingsSeason({ ...full, season: { year: 2026 } }, 2026)).toBe(2026);
    expect(standingsSeason({}, 2026)).toBeNull();
    const early = {
      season: { year: 2027 },
      children: [
        {
          name: 'Eastern Conference',
          standings: {
            entries: [{ team: { id: '1' }, stats: [{ name: 'gamesPlayed', value: 2 }] }],
          },
        },
      ],
    };
    expect(standingsSeason(early, 2026)).toBe(2027);
  });
});
