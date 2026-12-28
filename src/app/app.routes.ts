import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'MLS Scoreboard — Jogos e placares da Major League Soccer',
    loadComponent: () =>
      import('./pages/matches-page/matches-page').then((m) => m.MatchesPageComponent),
  },
  {
    path: 'classificacao',
    title: 'Classificação — MLS Scoreboard',
    loadComponent: () =>
      import('./pages/standings-page/standings-page').then((m) => m.StandingsPageComponent),
  },
  { path: '**', redirectTo: '' },
];
