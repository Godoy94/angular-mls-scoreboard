import { Injectable, computed, signal } from '@angular/core';
import { FavoriteClub } from '../models/mls.models';
import { isFavoriteClub } from '../utils/mls-utils';

export const FAVORITE_CLUB_KEY = 'mls-scoreboard:clube-favorito';

function read(): FavoriteClub | null {
  try {
    const raw = localStorage.getItem(FAVORITE_CLUB_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isFavoriteClub(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class FavoriteClubService {
  private readonly state = signal<FavoriteClub | null>(read());

  readonly club = this.state.asReadonly();
  readonly hasClub = computed(() => this.state() !== null);

  isFavorite(id: string): boolean {
    return this.state()?.id === id;
  }

  /** Define o clube favorito; se já for o favorito, remove. Retorna o clube salvo ou null. */
  toggle(club: FavoriteClub): FavoriteClub | null {
    const next = this.isFavorite(club.id) ? null : { id: club.id, name: club.name };
    this.state.set(next);
    try {
      if (next) localStorage.setItem(FAVORITE_CLUB_KEY, JSON.stringify(next));
      else localStorage.removeItem(FAVORITE_CLUB_KEY);
    } catch {
      // Armazenamento indisponível: mantém apenas em memória.
    }
    return next;
  }

  clear(): void {
    const current = this.state();
    if (current) this.toggle(current);
  }
}
