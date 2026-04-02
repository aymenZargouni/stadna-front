import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AdminStadiumsComponent } from './pages/stadiums/admin-stadiums.component';
import { AdminMatchesComponent } from './pages/matches/admin-matches.component';
import { AdminNewsComponent } from './pages/news/admin-news.component';
import { AdminSettingsComponent } from './pages/settings/admin-settings.component';
import { AdminTeamsComponent } from './pages/teams/admin-teams.component';
import { AdminTournamentsComponent } from './pages/tournaments/admin-tournaments.component';
import { AdminStoreComponent } from './pages/store/admin-store.component';
import { AdminForumComponent } from './pages/forum/admin-forum.component';
import { AdminUsersComponent } from './pages/users/admin-users.component';

const routes: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'stadiums', component: AdminStadiumsComponent },
      { path: 'matches', component: AdminMatchesComponent },
      { path: 'teams', component: AdminTeamsComponent },
      { path: 'tournaments', component: AdminTournamentsComponent },
      { path: 'store', component: AdminStoreComponent },
      { path: 'news', component: AdminNewsComponent },
      { path: 'forum', component: AdminForumComponent },
      { path: 'users', component: AdminUsersComponent },
      { path: 'settings', component: AdminSettingsComponent }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BackofficeRoutingModule { }
