import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, catchError, of } from 'rxjs';
import { Match, StandingRow, TeamRef } from '../../models/mls.models';
import { EspnService } from '../../services/espn.service';
import { FavoriteClubService } from '../../services/favorite-club.service';
import {
  filterMatches,
  formatDateTime,
  formatDay,
  scoreText,
  summarizeTeam,
  teamsFrom,
  toEspnDate,
} from '../../utils/mls-utils';

@Component({
  selector: 'app-matches-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './matches-page.html',
  styleUrl: './matches-page.scss',
})
export class MatchesPageComponent implements OnInit {
  private readonly api = inject(EspnService);
  private readonly destroyRef = inject(DestroyRef);
  readonly favoriteClub = inject(FavoriteClubService);

  readonly formatDateTime = formatDateTime;
  readonly formatDay = formatDay;
  readonly scoreText = scoreText;

  readonly teamControl = new FormControl('', { nonNullable: true });
  readonly stateControl = new FormControl('', { nonNullable: true });
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly dateControl = new FormControl('', { nonNullable: true });

  readonly matches = signal<Match[]>([]);
  readonly standings = signal<StandingRow[]>([]);
  readonly season = signal<number | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly fallbackNote = signal<string | null>(null);
  readonly selectedDate = signal<string | null>(null);
  readonly teamId = signal('');
  readonly stateFilter = signal('');
  readonly term = signal('');

  private sub: Subscription | null = null;

  readonly teams = computed<TeamRef[]>(() => teamsFrom(this.matches(), this.standings()));
  readonly visible = computed(() =>
    filterMatches(this.matches(), this.teamId(), this.stateFilter(), this.term()),
  );
  readonly liveCount = computed(() => this.matches().filter((m) => m.state === 'in').length);
  readonly finishedCount = computed(() => this.matches().filter((m) => m.state === 'post').length);
  readonly goals = computed(() =>
    this.matches().reduce(
      (acc, m) => acc + (m.state === 'pre' ? 0 : (m.home.score ?? 0) + (m.away.score ?? 0)),
      0,
    ),
  );
  readonly periodLabel = computed(() => {
    const list = this.matches();
    if (!list.length) return '';
    const first = formatDay(list[0].date);
    const last = formatDay(list[list.length - 1].date);
    return first === last ? first : `${first} a ${last}`;
  });
  readonly favoriteSummary = computed(() => {
    const club = this.favoriteClub.club();
    return club ? summarizeTeam(this.matches(), club.id) : null;
  });
  readonly favoritePosition = computed(() => {
    const club = this.favoriteClub.club();
    return club ? (this.standings().find((r) => r.team.id === club.id) ?? null) : null;
  });

  ngOnInit(): void {
    this.teamControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((v) => this.teamId.set(v));
    this.stateControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((v) => this.stateFilter.set(v));
    this.searchControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((v) => this.term.set(v));
    this.loadStandings();
    this.load();
  }

  loadStandings(): void {
    this.api
      .standings()
      .pipe(catchError(() => of({ season: null, rows: [], conferences: [] })))
      .subscribe((s) => {
        this.standings.set(s.rows);
        if (s.season && !this.season()) this.season.set(s.season);
      });
  }

  /** Carrega a rodada atual (padrão) ou os jogos de uma data AAAAMMDD. */
  load(dates: string | null = this.selectedDate()): void {
    this.loading.set(true);
    this.error.set(null);
    this.fallbackNote.set(null);
    this.sub?.unsubscribe();
    this.sub = this.api.scoreboard(dates).subscribe({
      next: (board) => {
        if (board.season) this.season.set(board.season);
        if (!board.matches.length && !dates) {
          this.loadSeasonFallback(board.season ?? new Date().getFullYear());
          return;
        }
        this.matches.set(board.matches);
        this.loading.set(false);
      },
      error: () => {
        this.matches.set([]);
        this.loading.set(false);
        this.error.set(
          'Não foi possível consultar os jogos na ESPN agora. Verifique sua conexão e tente novamente.',
        );
      },
    });
  }

  /** Fora de temporada a rodada atual pode vir vazia: busca os jogos da temporada. */
  private loadSeasonFallback(season: number): void {
    this.api.scoreboard(String(season)).subscribe({
      next: (board) => {
        const recent = [...board.matches].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
        this.matches.set(recent.sort((a, b) => a.date.localeCompare(b.date)));
        this.loading.set(false);
        if (recent.length)
          this.fallbackNote.set(
            `Nenhuma rodada atual disponível. Exibindo os jogos mais recentes da temporada ${season}.`,
          );
      },
      error: () => {
        this.matches.set([]);
        this.loading.set(false);
      },
    });
  }

  applyDate(): void {
    const value = this.dateControl.value;
    const espn = value ? toEspnDate(value) : null;
    this.selectedDate.set(espn);
    this.load(espn);
  }

  showCurrentRound(): void {
    this.dateControl.setValue('');
    this.selectedDate.set(null);
    this.load(null);
  }

  retry(): void {
    this.load();
    if (!this.standings().length) this.loadStandings();
  }

  showFavoriteOnly(): void {
    const club = this.favoriteClub.club();
    if (!club) return;
    this.teamControl.setValue(this.teamId() === club.id ? '' : club.id);
  }

  toggleFavorite(team: TeamRef): void {
    this.favoriteClub.toggle({ id: team.id, name: team.name });
  }

  clearFilters(): void {
    this.teamControl.setValue('');
    this.stateControl.setValue('');
    this.searchControl.setValue('');
  }

  hideBrokenLogo(event: Event): void {
    (event.target as HTMLImageElement).style.visibility = 'hidden';
  }
}
