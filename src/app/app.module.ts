import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NavbarComponent } from './layout/navbar/navbar.component';
import { FooterComponent } from './layout/footer/footer.component';
import { HomeComponent } from './pages/home/home.component';
import { StadiumsComponent } from './pages/stadiums/stadiums.component';
import { TeamsComponent } from './pages/teams/teams.component';
import { TournamentsComponent } from './pages/tournaments/tournaments.component';
import { StoreComponent } from './pages/store/store.component';
import { NewsComponent } from './pages/news/news.component';
import { ForumComponent } from './pages/forum/forum.component';
import { LoginComponent } from './pages/auth/login/login.component';
import { RegisterComponent } from './pages/auth/register/register.component';
import { AdminLayoutComponent } from './layout/admin/admin-layout/admin-layout.component';
import { DashboardComponent } from './pages/admin/dashboard/dashboard.component';
import { AdminStadiumsComponent } from './pages/admin/admin-stadiums/admin-stadiums.component';
import { AdminMatchesComponent } from './pages/admin/admin-matches/admin-matches.component';
import { AdminTeamsComponent } from './pages/admin/admin-teams/admin-teams.component';
import { AdminTournamentsComponent } from './pages/admin/admin-tournaments/admin-tournaments.component';
import { AdminStoreComponent } from './pages/admin/admin-store/admin-store.component';
import { AdminNewsComponent } from './pages/admin/admin-news/admin-news.component';
import { AdminForumComponent } from './pages/admin/admin-forum/admin-forum.component';
import { AdminUsersComponent } from './pages/admin/admin-users/admin-users.component';
import { AdminSettingsComponent } from './pages/admin/admin-settings/admin-settings.component';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    FooterComponent,
    HomeComponent,
    StadiumsComponent,
    TeamsComponent,
    TournamentsComponent,
    StoreComponent,
    NewsComponent,
    ForumComponent,
    LoginComponent,
    RegisterComponent,
    AdminLayoutComponent,
    DashboardComponent,
    AdminStadiumsComponent,
    AdminMatchesComponent,
    AdminTeamsComponent,
    AdminTournamentsComponent,
    AdminStoreComponent,
    AdminNewsComponent,
    AdminForumComponent,
    AdminUsersComponent,
    AdminSettingsComponent
  ],
  imports: [
    BrowserModule,
    ReactiveFormsModule,
    RouterModule,
    AppRoutingModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
