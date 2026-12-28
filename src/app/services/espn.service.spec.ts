import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Scoreboard, Standings } from '../models/mls.models';
import { scoreboardFixture, standingsFixture } from '../testing/mls-fixtures';
import { ESPN_SCOREBOARD_API, ESPN_STANDINGS_API, EspnService } from './espn.service';

describe('EspnService', () => {
  let service: EspnService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EspnService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('usa o host site.web.api.espn.com', () => {
    expect(ESPN_SCOREBOARD_API).toContain('site.web.api.espn.com');
    expect(ESPN_STANDINGS_API).toContain('site.web.api.espn.com');
  });

  it('busca a rodada atual sem parâmetros', () => {
    let result: Scoreboard | undefined;
    service.scoreboard().subscribe((r) => (result = r));
    const req = httpMock.expectOne((r) => r.url === ESPN_SCOREBOARD_API);
    expect(req.request.params.keys()).toHaveLength(0);
    req.flush(scoreboardFixture);
    expect(result?.matches).toHaveLength(4);
  });

  it('busca jogos por data ou temporada', () => {
    service.scoreboard('20260405').subscribe();
    const req = httpMock.expectOne((r) => r.url === ESPN_SCOREBOARD_API);
    expect(req.request.params.get('dates')).toBe('20260405');
    req.flush(scoreboardFixture);
    service.scoreboard('2026').subscribe();
    const season = httpMock.expectOne((r) => r.url === ESPN_SCOREBOARD_API);
    expect(season.request.params.get('dates')).toBe('2026');
    season.flush(scoreboardFixture);
  });

  it('busca a classificação', () => {
    let result: Standings | undefined;
    service.standings().subscribe((r) => (result = r));
    httpMock.expectOne((r) => r.url === ESPN_STANDINGS_API).flush(standingsFixture);
    expect(result?.rows).toHaveLength(6);
    service.standings(2025).subscribe();
    const req = httpMock.expectOne((r) => r.url === ESPN_STANDINGS_API);
    expect(req.request.params.get('season')).toBe('2025');
    req.flush(standingsFixture);
  });

  it('propaga erros HTTP', () => {
    let failed = false;
    service.scoreboard().subscribe({ error: () => (failed = true) });
    httpMock
      .expectOne((r) => r.url === ESPN_SCOREBOARD_API)
      .flush('erro', { status: 500, statusText: 'Erro' });
    expect(failed).toBe(true);
  });
});
