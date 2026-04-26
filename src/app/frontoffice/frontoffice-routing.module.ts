import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../auth/guards/auth.guard';
import { HomeComponent } from './pages/home/home.component';
import { StadiumsComponent } from './pages/stadiums/stadiums.component';
import { MyStadiumsComponent } from './pages/my-stadiums/my-stadiums.component';
import { MyBookingsComponent } from './pages/my-bookings/my-bookings.component';
import { BookingManagementComponent } from './pages/booking-management/booking-management.component';
import { TeamsComponent } from './pages/teams/teams.component';
import { TournamentsComponent } from './pages/tournaments/tournaments.component';
import { TournamentListComponent } from './pages/tournaments/tournament-list.component';
import { TournamentDetailComponent } from './pages/tournaments/tournament-detail.component';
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

import { MatchListComponent } from './pages/matches/match-list.component';
import { MatchDetailComponent } from './pages/matches/match-detail.component';
import { WishlistComponent } from './pages/store/whishlist/whishlist.component';
import { ProductDetailComponent } from './pages/store/product-detail/product-detail.component';
import { CartComponent } from './pages/store/cart/cart.component';
import { CheckoutComponent } from './pages/store/checkout/checkout.component';
import { ArbitrageComponent } from './pages/arbitrage/arbitrage/arbitrage.component'; 
import { SponsorComponent } from './pages/sponsor/sponsor.component'; 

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
  { path: 'tournaments', component: TournamentListComponent },
  { path: 'tournaments/legacy', component: TournamentsComponent },
  { path: 'tournaments/:id', component: TournamentDetailComponent },
  { path: 'store', component: StoreComponent },
  { path: 'tournaments', component: TournamentsComponent },

  {
  path: 'store',
  children: [
    { path: '', component: StoreComponent },
    { path: 'wishlist', component: WishlistComponent },
    { path: 'product/:id', component: ProductDetailComponent },
    { path: 'cart', component: CartComponent },
    { path: 'checkout', component: CheckoutComponent },
    {
      path: 'orders',
      canMatch: [AuthGuard],
      loadComponent: () =>
        import('./pages/store/my-orders/my-orders.component').then((m) => m.MyOrdersComponent)
    }
  ]
}
,
  { path: 'news', component: NewsComponent },
  { path: 'forum', component: ForumComponent },
  { path: 'games/fantasy', component: FantasyListComponent },
  { path: 'games/:id/play', component: GamePlayComponent },
  { path: 'games/:id/squad', component: SquadBuilderComponent },
  { path: 'matches', component: MatchListComponent },
  { path: 'matches/:id', component: MatchDetailComponent },
  { path: 'arbitrage', component: ArbitrageComponent },
  { path: 'sponsor', component: SponsorComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FrontofficeRoutingModule { }
