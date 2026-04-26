import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BackofficeRoutingModule } from './backoffice-routing.module';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AdminStadiumsComponent } from './pages/stadiums/admin-stadiums.component';
import { AdminTeamsComponent } from './pages/teams/admin-teams.component';
import { AdminTournamentsComponent } from './pages/tournaments/admin-tournaments.component';
import { TournamentFormComponent } from './pages/tournaments/tournament-form.component';
import { AdminMatchesComponent } from './pages/matches/admin-matches.component';
import { MatchFormComponent } from './pages/matches/match-form.component';
import { AdminStoreComponent } from './pages/store/admin-store.component';
import { AdminOrdersComponent } from './pages/store/orders/admin-orders.component';
import { AdminNewsComponent } from './pages/news/admin-news.component';
import { AdminForumComponent } from './pages/forum/admin-forum.component';
import { AdminUsersComponent } from './pages/users/admin-users.component';
import { AdminSettingsComponent } from './pages/settings/admin-settings.component';
import { SharedModule } from '../shared/shared.module';
import { ArbitrageComponent } from './pages/arbitrage/arbitrage.component';
import { SponsorComponent } from './pages/sponsor/sponsor.component';

@NgModule({
  declarations: [
    AdminLayoutComponent,
    DashboardComponent,
    AdminStadiumsComponent,
    AdminTeamsComponent,
    AdminStoreComponent,
    AdminOrdersComponent,
    AdminNewsComponent,
    AdminForumComponent,
    AdminUsersComponent,
    AdminSettingsComponent,
    ArbitrageComponent,
    SponsorComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    BackofficeRoutingModule,
    SharedModule
  ]
})
export class BackofficeModule { }