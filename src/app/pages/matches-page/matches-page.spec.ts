import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ESPN_SCOREBOARD_API, ESPN_STANDINGS_API } from '../../services/espn.service';
import { FAVORITE_CLUB_KEY } from '../../services/favorite-club.service';
import {
  emptyScoreboardFixture,
  scoreboardFixture,
  standingsFixture,
} from '../../testing/mls-fixtures';
import { MatchesPageComponent } from './matches-page';

describe('MatchesPageComponent', () => {
  let fixture: ComponentFixture<MatchesPageComponent>;
  let component: MatchesPageComponent;
  let httpMock: HttpTestingController;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';

  const flushStandings = (fail = false) => {
    const req = httpMock.expectOne((r) => r.url === ESPN_STANDINGS_API);
    if (fail) req.flush('erro', { status: 500, statusText: 'Erro' });
    else req.flush(standingsFixture);
    fixture.detectChanges();
  };

  const flushBoard = (opts: { body?: unknown; fail?: boolean; dates?: string | null } = {}) => {
    const req = httpMock.expectOne((r) => r.url === ESPN_SCOREBOARD_API);
    if (opts.dates !== undefined) expect(req.request.params.get('dates')).toBe(opts.dates);
    if (opts.fail) req.flush('erro', { status: 503, statusText: 'Indisponível' });
    else req.flush(opts.body ?? scoreboardFixture);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MatchesPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(MatchesPageComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('carrega jogos da rodada e a classificação', () => {
    fixture.detectChanges();
    expect(text()).toContain('Carregando jogos da MLS');
    flushBoard({ dates: null });
    flushStandings();
    expect(el().querySelectorAll('.match')).toHaveLength(4);
    expect(text()).toContain('Napoli');
    expect(text()).toContain('temporada 2026');
    expect(component.teams().length).toBeGreaterThanOrEqual(6);
    expect(component.liveCount()).toBe(1);
    expect(component.goals()).toBe(9);
  });

  it('mostra erro e tenta novamente', () => {
    fixture.detectChanges();
    flushBoard({ fail: true });
    flushStandings(true);
    expect(el().querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível consultar os jogos',
    );
    component.retry();
    fixture.detectChanges();
    flushBoard();
    flushStandings();
    expect(el().querySelectorAll('.match')).toHaveLength(4);
  });

  it('usa os jogos da temporada quando a rodada atual vem vazia', () => {
    fixture.detectChanges();
    flushBoard({ body: emptyScoreboardFixture });
    flushStandings();
    flushBoard({ dates: '2026' });
    expect(el().querySelectorAll('.match')).toHaveLength(4);
    expect(text()).toContain('Exibindo os jogos mais recentes da temporada 2026');
  });

  it('mostra estado vazio quando não há jogos', () => {
    fixture.detectChanges();
    flushBoard({ body: emptyScoreboardFixture });
    flushStandings();
    flushBoard({ body: emptyScoreboardFixture, dates: '2026' });
    expect(text()).toContain('Nenhum jogo disponível no momento');
  });

  it('busca jogos de uma data específica', () => {
    fixture.detectChanges();
    flushBoard();
    flushStandings();
    component.dateControl.setValue('2026-04-05');
    component.applyDate();
    fixture.detectChanges();
    flushBoard({ body: emptyScoreboardFixture, dates: '20260405' });
    expect(text()).toContain('Nenhum jogo da MLS nesta data');
    component.showCurrentRound();
    fixture.detectChanges();
    flushBoard({ dates: null });
    expect(el().querySelectorAll('.match')).toHaveLength(4);
  });

  it('filtra por time, situação e busca', () => {
    fixture.detectChanges();
    flushBoard();
    flushStandings();
    component.teamControl.setValue('819');
    fixture.detectChanges();
    expect(el().querySelectorAll('.match')).toHaveLength(2);
    component.teamControl.setValue('');
    component.stateControl.setValue('in');
    fixture.detectChanges();
    expect(el().querySelectorAll('.match')).toHaveLength(1);
    component.stateControl.setValue('');
    component.searchControl.setValue('maracana');
    fixture.detectChanges();
    expect(el().querySelectorAll('.match')).toHaveLength(1);
    component.searchControl.setValue('inexistente');
    fixture.detectChanges();
    expect(text()).toContain('Nenhum jogo corresponde aos filtros');
    component.clearFilters();
    fixture.detectChanges();
    expect(el().querySelectorAll('.match')).toHaveLength(4);
  });

  it('define o clube favorito e mostra o resumo', () => {
    fixture.detectChanges();
    flushBoard();
    flushStandings();
    const fav = el().querySelector<HTMLButtonElement>('.fav');
    fav?.click();
    fixture.detectChanges();
    expect(component.favoriteClub.club()?.name).toBe('Napoli');
    expect(JSON.parse(localStorage.getItem(FAVORITE_CLUB_KEY) ?? 'null').id).toBe('3458');
    expect(text()).toContain('Sua franquia');
    expect(text()).toContain('Posição na classificação indisponível');
    component.showFavoriteOnly();
    fixture.detectChanges();
    expect(el().querySelectorAll('.match')).toHaveLength(1);
    component.showFavoriteOnly();
    fixture.detectChanges();
    expect(el().querySelectorAll('.match')).toHaveLength(4);
    component.favoriteClub.clear();
    fixture.detectChanges();
    expect(text()).not.toContain('Sua franquia');
  });
});
