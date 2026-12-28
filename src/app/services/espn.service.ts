import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Scoreboard, ScoreboardResponse, Standings, StandingsResponse } from '../models/mls.models';
import { mapScoreboard, mapStandings } from '../utils/mls-utils';

export const ESPN_SCOREBOARD_API =
  'https://site.web.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard';
export const ESPN_STANDINGS_API =
  'https://site.web.api.espn.com/apis/v2/sports/soccer/usa.1/standings';

@Injectable({ providedIn: 'root' })
export class EspnService {
  private readonly http = inject(HttpClient);

  /**
   * Jogos da rodada atual (sem parâmetros), de uma data (AAAAMMDD) ou de uma temporada (AAAA).
   */
  scoreboard(dates?: string | null): Observable<Scoreboard> {
    let params = new HttpParams();
    if (dates) params = params.set('dates', dates);
    return this.http
      .get<ScoreboardResponse>(ESPN_SCOREBOARD_API, { params })
      .pipe(map(mapScoreboard));
  }

  standings(season?: number | null): Observable<Standings> {
    let params = new HttpParams();
    if (season) params = params.set('season', String(season));
    return this.http.get<StandingsResponse>(ESPN_STANDINGS_API, { params }).pipe(map(mapStandings));
  }
}
