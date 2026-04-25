import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { StadiumsComponent } from './pages/stadiums/stadiums.component';
import { MyStadiumsComponent } from './pages/my-stadiums/my-stadiums.component';
import { MyBookingsComponent } from './pages/my-bookings/my-bookings.component';
import { BookingManagementComponent } from './pages/booking-management/booking-management.component';
import { TeamsComponent } from './pages/teams/teams.component';
import { TournamentsComponent } from './pages/tournaments/tournaments.component';
import { StoreComponent } from './pages/store/store.component';
import { NewsComponent } from './pages/news/news.component';
import { ForumComponent } from './pages/forum/forum.component';
import { GamesComponent } from './pages/games/games.component';
import { GamePlayComponent } from './pages/games/game-play/game-play.component';
import { FantasyListComponent } from './pages/games/fantasy-list/fantasy-list.component';
import { SquadBuilderComponent } from './pages/games/squad-builder/squad-builder.component';
import { PaymentSuccessComponent } from './pages/payment-success/payment-success.component';
import { PaymentCancelComponent } from './pages/payment-cancel/payment-cancel.component';
import { TeamCalendarComponent } from './pages/teams/team-calendar/team-calendar.component';


const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'stadiums', component: StadiumsComponent },
  { path: 'my-stadiums', component: MyStadiumsComponent },
  { path: 'my-bookings', component: MyBookingsComponent },
  { path: 'payment/success', component: PaymentSuccessComponent },
  { path: 'payment/cancel', component: PaymentCancelComponent },
  { path: 'booking-management', component: BookingManagementComponent },
  { path: 'teams/calendar',  component: TeamCalendarComponent },
  { path: 'teams', component: TeamsComponent },
  { path: 'tournaments', component: TournamentsComponent },
  { path: 'store', component: StoreComponent },
  { path: 'news', component: NewsComponent },
  { path: 'forum', component: ForumComponent },
  { path: 'games', component: GamesComponent },
  { path: 'games/fantasy', component: FantasyListComponent },
  { path: 'games/:id/play', component: GamePlayComponent },
  { path: 'games/:id/squad', component: SquadBuilderComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FrontofficeRoutingModule { }
