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
import { AdminOrdersComponent } from './pages/store/orders/admin-orders.component';
import { AdminForumComponent } from './pages/forum/admin-forum.component';
import { AdminUsersComponent } from './pages/users/admin-users.component';

import { FantasyGameComponent } from './pages/games/fantasy-game/fantasy-game.component';
import { AddFantasyGameComponent } from './pages/games/fantasy-game/add-fantasy-game/add-fantasy-game.component';
import { FantasyTeamComponent } from './pages/games/fantasy-team/fantasy-team.component';
import { SkillChallengeComponent } from './pages/games/skill-challenge/skill-challenge.component';
import { GamesTrackComponent } from './pages/games/games-track/games-track.component';
import { VarProAdminComponent } from './pages/var-pro/var-pro-admin.component';
import { FreekickManageComponent } from './pages/games/freekick-manage/freekick-manage.component';

import { ArbitrageComponent } from './pages/arbitrage/arbitrage.component';
import { SponsorComponent } from './pages/sponsor/sponsor.component';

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
      { path: 'orders', component: AdminOrdersComponent },
      { path: 'news', component: AdminNewsComponent },
      { path: 'forum', component: AdminForumComponent },
      { path: 'users', component: AdminUsersComponent },
      { path: 'settings', component: AdminSettingsComponent },
      { path: 'arbitrage', component: ArbitrageComponent },
      { path: 'sponsor', component: SponsorComponent }, // ✅ corrigé

      {
        path: 'games',
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'fantasy' },
          { path: 'fantasy', component: FantasyGameComponent },
          { path: 'fantasy/add', component: AddFantasyGameComponent },
          { path: 'fantasy-team', component: FantasyTeamComponent },
          { path: 'skill-challenges', component: SkillChallengeComponent },
          { path: 'track', component: GamesTrackComponent },
          { path: 'freekick', component: FreekickManageComponent }
        ]
      },
      { path: 'var-pro', component: VarProAdminComponent }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BackofficeRoutingModule {}