import { Routes } from '@angular/router';

export const HOME_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home-page/home-page').then((m) => m.HomePage),
  },
  {
    path: 'grupos-contables',
    loadComponent: () =>
      import('../grupos-contables/grupos-contables.component').then(
        (m) => m.GruposContablesComponent,
      ),
  },
];
