import { ScoreboardResponse, StandingsResponse } from '../models/mls.models';

export const scoreboardFixture: ScoreboardResponse = {
  season: { year: 2026 },
  leagues: [{ season: { year: 2026 }, calendar: [] }],
  events: [
    {
      id: '1',
      date: '2026-12-03T00:30Z',
      competitions: [
        {
          status: {
            displayClock: "90'+7'",
            type: { state: 'post', completed: true, description: 'Full Time' },
          },
          venue: { fullName: 'Arena da Baixada', address: { city: 'Curitiba' } },
          competitors: [
            {
              homeAway: 'home',
              score: '1',
              winner: false,
              team: {
                id: '3458',
                displayName: 'Napoli',
                abbreviation: 'NAP',
                logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/3458.png',
              },
            },
            {
              homeAway: 'away',
              score: '1',
              winner: false,
              team: { id: '2026', displayName: 'São Paulo', abbreviation: 'SAO' },
            },
          ],
        },
      ],
    },
    {
      id: '2',
      date: '2026-12-03T00:30Z',
      competitions: [
        {
          status: { type: { state: 'post', completed: true, description: 'Full Time' } },
          venue: { fullName: 'Maracanã', address: { city: 'Rio de Janeiro' } },
          competitors: [
            {
              homeAway: 'home',
              score: '3',
              winner: true,
              team: { id: '819', displayName: 'Inter', abbreviation: 'INT' },
            },
            {
              homeAway: 'away',
              score: '0',
              winner: false,
              team: { id: '9318', displayName: 'Como', abbreviation: 'COM' },
            },
          ],
        },
      ],
    },
    {
      id: '3',
      date: '2026-12-06T19:00Z',
      competitions: [
        {
          status: { displayClock: "67'", type: { state: 'in', description: 'In Progress' } },
          competitors: [
            {
              homeAway: 'home',
              score: '2',
              team: { id: '2029', displayName: 'Juventus', abbreviation: 'JUV' },
            },
            {
              homeAway: 'away',
              score: '2',
              team: { id: '874', displayName: 'Corinthians', abbreviation: 'COR' },
            },
          ],
        },
      ],
    },
    {
      id: '4',
      date: '2026-12-07T19:00Z',
      competitions: [
        {
          status: { type: { state: 'pre', description: 'Scheduled' } },
          competitors: [
            {
              homeAway: 'home',
              score: '0',
              team: { id: '2026', displayName: 'São Paulo', abbreviation: 'SAO' },
            },
            {
              homeAway: 'away',
              score: '0',
              team: { id: '819', displayName: 'Inter', abbreviation: 'INT' },
            },
          ],
        },
      ],
    },
  ],
};

export const emptyScoreboardFixture: ScoreboardResponse = { season: { year: 2026 }, events: [] };

function entry(
  id: string,
  name: string,
  rank: number,
  points: number,
  extra: Partial<Record<string, number>> = {},
) {
  return {
    team: {
      id,
      displayName: name,
      abbreviation: name.slice(0, 3).toUpperCase(),
      logos: [{ href: `https://a.espncdn.com/${id}.png` }],
    },
    stats: [
      { name: 'rank', value: rank },
      { name: 'points', value: points },
      { name: 'gamesPlayed', value: extra['gamesPlayed'] ?? 38 },
      { name: 'wins', value: extra['wins'] ?? 20 },
      { name: 'ties', value: extra['ties'] ?? 10 },
      { name: 'losses', value: extra['losses'] ?? 8 },
      { name: 'pointsFor', value: extra['pointsFor'] ?? 60 },
      { name: 'pointsAgainst', value: extra['pointsAgainst'] ?? 30 },
      { name: 'pointDifferential', value: extra['pointDifferential'] ?? 30 },
    ],
  };
}

function conference(
  name: string,
  abbreviation: string,
  teams: [string, string, number, number, string?][],
) {
  return {
    name,
    abbreviation,
    standings: {
      entries: teams.map(([id, teamName, rank, points, note]) => ({
        ...entry(id, teamName, rank, points, { pointDifferential: points - 40 }),
        ...(note ? { note: { description: note, color: '#B5E7CE', rank } } : {}),
      })),
    },
  };
}

const PLAYOFF = 'Qualifies for MLS Cup Playoffs - Round One Best-of-3 series';
const WILD = 'Qualifies for MLS Cup Playoffs - Wild Card Matches';

export const standingsFixture: StandingsResponse = {
  season: { year: 2026 },
  children: [
    conference('Western Conference', 'West', [
      ['9726', 'Vancouver Whitecaps', 1, 63, PLAYOFF],
      ['187', 'LA Galaxy', 8, 44, WILD],
      ['9727', 'San Diego FC', 13, 30],
    ]),
    conference('Eastern Conference', 'East', [
      ['18986', 'Nashville SC', 1, 77, PLAYOFF],
      ['20232', 'Inter Miami CF', 2, 60, PLAYOFF],
      ['190', 'New England Revolution', 9, 41, WILD],
    ]),
  ],
};

export const emptyStandingsFixture: StandingsResponse = { children: [] };
