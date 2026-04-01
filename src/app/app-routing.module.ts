import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminLayoutComponent } from './layout/admin/admin-layout/admin-layout.component';
import { AdminForumComponent } from './pages/admin/admin-forum/admin-forum.component';
import { AdminMatchesComponent } from './pages/admin/admin-matches/admin-matches.component';
import { AdminNewsComponent } from './pages/admin/admin-news/admin-news.component';
import { AdminSettingsComponent } from './pages/admin/admin-settings/admin-settings.component';
import { AdminStadiumsComponent } from './pages/admin/admin-stadiums/admin-stadiums.component';
import { AdminStoreComponent } from './pages/admin/admin-store/admin-store.component';
import { AdminTeamsComponent } from './pages/admin/admin-teams/admin-teams.component';
import { AdminTournamentsComponent } from './pages/admin/admin-tournaments/admin-tournaments.component';
import { AdminUsersComponent } from './pages/admin/admin-users/admin-users.component';
import { DashboardComponent } from './pages/admin/dashboard/dashboard.component';
import { LoginComponent } from './pages/auth/login/login.component';
import { RegisterComponent } from './pages/auth/register/register.component';
import { ForumComponent } from './pages/forum/forum.component';
import { HomeComponent } from './pages/home/home.component';
import { NewsComponent } from './pages/news/news.component';
import { StadiumsComponent } from './pages/stadiums/stadiums.component';
import { StoreComponent } from './pages/store/store.component';
import { TeamsComponent } from './pages/teams/teams.component';
import { TournamentsComponent } from './pages/tournaments/tournaments.component';

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'stadiums', component: StadiumsComponent },
  { path: 'teams', component: TeamsComponent },
  { path: 'tournaments', component: TournamentsComponent },
  { path: 'store', component: StoreComponent },
  { path: 'news', component: NewsComponent },
  { path: 'forum', component: ForumComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  {
    path: 'admin',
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
  },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
