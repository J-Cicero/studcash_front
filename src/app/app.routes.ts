import { Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'auth/login',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'admin-gns',
    canActivate: [roleGuard('ADMIN_GNS')],
    loadComponent: () => import('./layouts/dashboard-layout/dashboard-layout.component').then(m => m.DashboardLayoutComponent),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/admin-gns/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'parametres',
        loadComponent: () => import('./features/admin-gns/parametres/parametres.component').then(m => m.ParametresGnsComponent)
      },
      {
        path: 'scolarite',
        loadComponent: () => import('./features/admin-gns/scolarite-years/scolarite-years.component').then(m => m.ScolariteYearsComponent)
      },
      {
        path: 'inscriptions',
        loadComponent: () => import('./features/admin-gns/inscriptions/inscriptions.component').then(m => m.InscriptionsComponent)
      },
      {
        path: 'versements/etudiants',
        loadComponent: () => import('./features/admin-gns/versements/versements-etudiants/versements-etudiants.component').then(m => m.VersementsEtudiantsComponent)
      },
      {
        path: 'versements-etudiants',
        loadComponent: () => import('./features/admin-gns/versements/versements-etudiants/versements-etudiants.component').then(m => m.VersementsEtudiantsComponent)
      },
      {
        path: 'versements/boutiques',
        loadComponent: () => import('./features/admin-gns/versements/versements-boutiques/versements-boutiques.component').then(m => m.VersementsBoutiquesComponent)
      },
      {
        path: 'versements-boutiques',
        loadComponent: () => import('./features/admin-gns/versements/versements-boutiques/versements-boutiques.component').then(m => m.VersementsBoutiquesComponent)
      },

      {
        path: 'transactions',
        loadComponent: () => import('./features/admin-gns/transactions/transactions.component').then(m => m.TransactionsComponent)
      },
      {
        path: 'revenus',
        loadComponent: () => import('./features/admin-gns/revenus/revenus.component').then(m => m.RevenusComponent)
      },
      {
        path: 'utilisateurs',
        loadComponent: () => import('./features/admin-gns/utilisateurs/utilisateurs.component').then(m => m.UtilisateursComponent)
      },
      {
        path: 'cards/create',
        loadComponent: () => import('./features/admin-gns/create-card/create-card.component').then(m => m.CreateCardComponent)
      },
      {
        path: 'cards',
        loadComponent: () => import('./features/admin-gns/cards/cards.component').then(m => m.CardsComponent)
      },
/*
      {
        path: 'carte-boutiques',
        loadComponent: () => import('./features/admin-gns/boutiques-map/boutiques-map.component').then(m => m.BoutiquesMapComponent)
      },
*/
      {
        path: 'universites',
        loadComponent: () => import('./features/admin-gns/universities/universities.component').then(m => m.UniversitiesComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent)
      }
    ]
  },
  {
    path: 'bank-portal',
    canActivate: [roleGuard('ADMIN_BANQUE')],
    loadComponent: () => import('./layouts/bank-layout/bank-layout.component').then(m => m.BankLayoutComponent),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/bank-portal/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'liquidations',
        loadComponent: () => import('./features/bank-portal/merchant-liquidations-bank/merchant-liquidations-bank.component').then(m => m.MerchantLiquidationsBankComponent)
      },
      {
        path: 'liquidations-etudiants',
        loadComponent: () => import('./features/bank-portal/student-liquidations-bank/student-liquidations-bank.component').then(m => m.StudentLiquidationsBankComponent)
      },
      {
        path: 'liquidations-marchands',
        loadComponent: () => import('./features/bank-portal/merchant-liquidations-bank/merchant-liquidations-bank.component').then(m => m.MerchantLiquidationsBankComponent)
      },
      {
        path: 'surveillance',
        loadComponent: () => import('./features/bank-portal/surveillance/surveillance.component').then(m => m.SurveillanceComponent)
      },
      {
        path: 'surveillance/student-audit',
        loadComponent: () => import('./features/bank-portal/surveillance/student-audit.component').then(m => m.StudentAuditComponent)
      },
      {
        path: 'surveillance/boutique-audit',
        loadComponent: () => import('./features/bank-portal/surveillance/boutique-audit.component').then(m => m.BoutiqueAuditComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/bank-portal/profile/bank-profile/bank-profile.component').then(m => m.BankProfileComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];

