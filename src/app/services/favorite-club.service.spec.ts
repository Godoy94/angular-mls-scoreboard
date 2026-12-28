import { TestBed } from '@angular/core/testing';
import { FAVORITE_CLUB_KEY, FavoriteClubService } from './favorite-club.service';

describe('FavoriteClubService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('define, troca e remove o clube favorito', () => {
    const service = TestBed.inject(FavoriteClubService);
    expect(service.hasClub()).toBe(false);
    expect(service.toggle({ id: '819', name: 'Inter' })).toEqual({ id: '819', name: 'Inter' });
    expect(service.isFavorite('819')).toBe(true);
    expect(JSON.parse(localStorage.getItem(FAVORITE_CLUB_KEY) ?? 'null')).toEqual({
      id: '819',
      name: 'Inter',
    });
    service.toggle({ id: '2029', name: 'Juventus' });
    expect(service.club()?.name).toBe('Juventus');
    expect(service.toggle({ id: '2029', name: 'Juventus' })).toBeNull();
    expect(localStorage.getItem(FAVORITE_CLUB_KEY)).toBeNull();
  });

  it('restaura o favorito salvo e ignora dados inválidos', () => {
    localStorage.setItem(FAVORITE_CLUB_KEY, JSON.stringify({ id: '819', name: 'Inter' }));
    expect(TestBed.inject(FavoriteClubService).club()?.id).toBe('819');
    TestBed.resetTestingModule();
    localStorage.setItem(FAVORITE_CLUB_KEY, '{x');
    expect(TestBed.inject(FavoriteClubService).club()).toBeNull();
    TestBed.resetTestingModule();
    localStorage.setItem(FAVORITE_CLUB_KEY, JSON.stringify({ id: 1 }));
    expect(TestBed.inject(FavoriteClubService).club()).toBeNull();
  });

  it('limpa o favorito', () => {
    const service = TestBed.inject(FavoriteClubService);
    service.clear();
    service.toggle({ id: '819', name: 'Inter' });
    service.clear();
    expect(service.hasClub()).toBe(false);
  });
});
