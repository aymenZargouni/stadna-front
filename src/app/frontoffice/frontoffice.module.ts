import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { FrontofficeRoutingModule } from './frontoffice-routing.module';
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
import { GameChatComponent } from './pages/games/game-play/game-chat/game-chat.component';
import { FantasyListComponent } from './pages/games/fantasy-list/fantasy-list.component';
import { SquadBuilderComponent } from './pages/games/squad-builder/squad-builder.component';
import { SkillChallengesComponent } from './pages/games/skill-challenges/skill-challenges.component';
import { SkillChallengePlayComponent } from './pages/games/skill-challenge-play/skill-challenge-play.component';
import { TransferWindowComponent } from './pages/games/transfer-window/transfer-window.component';
import { TradeWindowComponent } from './pages/games/trade-window/trade-window.component';
import { VarProComponent } from './pages/var-pro/var-pro.component';
import { FreekickChallengesComponent } from './pages/games/freekick-challenges/freekick-challenges.component';
import { FreekickPlayComponent } from './pages/games/freekick-play/freekick-play.component';
import { SharedModule } from '../shared/shared.module';
import { FullCalendarModule } from '@fullcalendar/angular';
import { TeamCalendarComponent } from './pages/teams/team-calendar/team-calendar.component';
import {RouterModule} from '@angular/router';
import { WishlistComponent } from './pages/store/whishlist/whishlist.component';
import { ProductDetailComponent } from './pages/store/product-detail/product-detail.component';
import { CartComponent } from './pages/store/cart/cart.component';
import { AuthModule } from '../auth/auth.module';
import { RecommendedProductsComponent } from './pages/store/recommended-products/recommended-products.component';
import { ArbitrageComponent } from './pages/arbitrage/arbitrage/arbitrage.component';
import { SponsorComponent } from './pages/sponsor/sponsor.component';

@NgModule({
  declarations: [
    HomeComponent,
    StadiumsComponent,
    MyStadiumsComponent,
    MyBookingsComponent,
    BookingManagementComponent,
    TeamsComponent,
    TournamentsComponent,
    StoreComponent,
    NewsComponent,
    ForumComponent,
    GamesComponent,
    GamePlayComponent,
    GameChatComponent,
    FantasyListComponent,
    SquadBuilderComponent,
    TeamCalendarComponent,
    WishlistComponent,
    ProductDetailComponent,
    CartComponent,
    RecommendedProductsComponent,
    ArbitrageComponent,
    SponsorComponent,
    SkillChallengesComponent,
    SkillChallengePlayComponent,
    TransferWindowComponent,
    TradeWindowComponent,
    VarProComponent,
    FreekickChallengesComponent,
    FreekickPlayComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    FrontofficeRoutingModule,
    SharedModule,
    FullCalendarModule,
    AuthModule
  ]
})
export class FrontofficeModule { }
