import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ESPN_STANDINGS_API } from '../../services/espn.service';
import { FAVORITE_CLUB_KEY } from '../../services/favorite-club.service';
import { emptyStandingsFixture, standingsFixture } from '../../testing/mls-fixtures';
import { StandingsPageComponent } from './standings-page';

describe('StandingsPageComponent', () => {
  let fixture: ComponentFixture<StandingsPageComponent>;
  let component: StandingsPageComponent;
  let httpMock: HttpTestingController;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';

  const flush = (opts: { body?: unknown; fail?: boolean; season?: string | null } = {}) => {
    const req = httpMock.expectOne((r) => r.url === ESPN_STANDINGS_API);
    if (opts.season !== undefined) expect(req.request.params.get('season')).toBe(opts.season);
    if (opts.fail) req.flush('erro', { status: 500, statusText: 'Erro' });
    else req.flush(opts.body ?? standingsFixture);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [StandingsPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(StandingsPageComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('carrega a classificação separada por conferência, com o Leste primeiro', () => {
    fixture.detectChanges();
    expect(text()).toContain('Carregando classificação');
    flush({ season: null });
    const titles = [...el().querySelectorAll('.conference__title')].map((t) =>
      t.textContent?.trim(),
    );
    expect(titles).toEqual(['Conferência Leste', 'Conferência Oeste']);
    expect(el().querySelectorAll('tbody tr')).toHaveLength(6);
    expect(text()).toContain('Nashville SC');
    expect(text()).toContain('+37');
    expect(component.leaders().map((l) => l.row?.team.name)).toEqual([
      'Nashville SC',
      'Vancouver Whitecaps',
    ]);
    expect(el().querySelector('tbody tr')?.className).toContain('zone-playoffs');
    expect(el().querySelectorAll('tbody tr.zone-wild-card')).toHaveLength(2);
  });

  it('mostra erro e tenta novamente', () => {
    fixture.detectChanges();
    flush({ fail: true });
    expect(el().querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível carregar a classificação',
    );
    component.load();
    fixture.detectChanges();
    flush();
    expect(el().querySelectorAll('tbody tr')).toHaveLength(6);
  });

  it('mostra estado vazio', () => {
    fixture.detectChanges();
    flush({ body: emptyStandingsFixture });
    expect(text()).toContain('ainda não está disponível');
  });

  it('troca de temporada', () => {
    fixture.detectChanges();
    flush();
    component.seasonControl.setValue(2025);
    component.changeSeason();
    flush({ season: '2025' });
  });

  it('filtra por conferência', () => {
    fixture.detectChanges();
    flush();
    component.setConference('west');
    fixture.detectChanges();
    expect(el().querySelectorAll('.conference')).toHaveLength(1);
    expect(text()).toContain('Conferência Oeste');
    expect(el().querySelector('.conferences')?.textContent).not.toContain('Nashville SC');
    component.setConference('east');
    fixture.detectChanges();
    expect(text()).toContain('Nashville SC');
    expect(el().querySelector('.conferences')?.textContent).not.toContain('LA Galaxy');
    component.setConference('all');
    fixture.detectChanges();
    expect(el().querySelectorAll('.conference')).toHaveLength(2);
  });

  it('busca franquia e marca favorita', () => {
    fixture.detectChanges();
    flush();
    component.search.setValue('miami');
    fixture.detectChanges();
    expect(el().querySelectorAll('tbody tr')).toHaveLength(1);
    component.search.setValue('zzz');
    fixture.detectChanges();
    expect(text()).toContain('Nenhuma franquia corresponde');
    component.search.setValue('');
    fixture.detectChanges();
    component.toggleFavorite(component.conferences()[0].rows[1].team);
    fixture.detectChanges();
    expect(localStorage.getItem(FAVORITE_CLUB_KEY)).toContain('Inter Miami CF');
    expect(text()).toContain('2º na Conferência Leste');
    component.onlyFavorite.set(true);
    fixture.detectChanges();
    expect(el().querySelectorAll('tbody tr')).toHaveLength(1);
    expect(text()).toContain('Inter Miami CF');
  });
});
