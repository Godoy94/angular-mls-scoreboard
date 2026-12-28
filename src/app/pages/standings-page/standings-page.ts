import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ConferenceStandings, StandingRow, TeamRef } from '../../models/mls.models';
import { EspnService } from '../../services/espn.service';
import { FavoriteClubService } from '../../services/favorite-club.service';
import { filterStandings, goalDiffText, zoneFor } from '../../utils/mls-utils';

export type ConferenceFilter = 'all' | 'east' | 'west';

@Component({
  selector: 'app-standings-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './standings-page.html',
  styleUrl: './standings-page.scss',
})
export class StandingsPageComponent implements OnInit {
  private readonly api = inject(EspnService);
  private readonly destroyRef = inject(DestroyRef);
  readonly favoriteClub = inject(FavoriteClubService);

  readonly goalDiffText = goalDiffText;

  readonly search = new FormControl('', { nonNullable: true });
  readonly seasonControl = new FormControl<number | null>(null);

  readonly conferences = signal<ConferenceStandings[]>([]);
  readonly season = signal<number | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly term = signal('');
  readonly conference = signal<ConferenceFilter>('all');
  readonly onlyFavorite = signal(false);

  private sub: Subscription | null = null;

  readonly currentYear = new Date().getFullYear();
  readonly seasonOptions = [this.currentYear, this.currentYear - 1, this.currentYear - 2];

  readonly rows = computed(() => this.conferences().flatMap((c) => c.rows));

  /** Conferências visíveis, já com busca, filtro de conferência e favorito aplicados. */
  readonly visibleConferences = computed(() => {
    const club = this.favoriteClub.club();
    return this.conferences()
      .filter((c) => this.conference() === 'all' || c.id === this.conference())
      .map((c) => {
        let rows = filterStandings(c.rows, this.term());
        if (this.onlyFavorite() && club) rows = rows.filter((r) => r.team.id === club.id);
        return { ...c, rows };
      })
      .filter((c) => c.rows.length > 0);
  });

  readonly visibleCount = computed(() =>
    this.visibleConferences().reduce((acc, c) => acc + c.rows.length, 0),
  );

  readonly leaders = computed(() =>
    this.conferences().map((c) => ({ conference: c.name, row: c.rows[0] ?? null })),
  );
  readonly totalGoals = computed(() => this.rows().reduce((acc, r) => acc + r.goalsFor, 0));
  readonly bestAttack = computed(
    () => [...this.rows()].sort((a, b) => b.goalsFor - a.goalsFor)[0] ?? null,
  );
  readonly bestDefense = computed(
    () => [...this.rows()].sort((a, b) => a.goalsAgainst - b.goalsAgainst)[0] ?? null,
  );
  readonly favoriteRow = computed(() => {
    const club = this.favoriteClub.club();
    if (!club) return null;
    for (const c of this.conferences()) {
      const row = c.rows.find((r) => r.team.id === club.id);
      if (row) return { conference: c.name, row };
    }
    return null;
  });

  ngOnInit(): void {
    this.search.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((v) => this.term.set(v));
    this.load();
  }

  load(
    season: number | null = this.seasonControl.value ? Number(this.seasonControl.value) : null,
  ): void {
    this.loading.set(true);
    this.error.set(null);
    this.sub?.unsubscribe();
    this.sub = this.api.standings(season).subscribe({
      next: (s) => {
        this.conferences.set(s.conferences);
        this.season.set(s.season ?? season);
        this.loading.set(false);
      },
      error: () => {
        this.conferences.set([]);
        this.loading.set(false);
        this.error.set(
          'Não foi possível carregar a classificação agora. Verifique sua conexão e tente novamente.',
        );
      },
    });
  }

  changeSeason(): void {
    const value = this.seasonControl.value;
    this.load(value ? Number(value) : null);
  }

  setConference(value: ConferenceFilter): void {
    this.conference.set(value);
  }

  zone(row: StandingRow, total: number): string {
    return zoneFor(row.rank, total, row.note) ?? '';
  }

  toggleFavorite(team: TeamRef): void {
    this.favoriteClub.toggle({ id: team.id, name: team.name });
  }

  hideBrokenLogo(event: Event): void {
    (event.target as HTMLImageElement).style.visibility = 'hidden';
  }
}
