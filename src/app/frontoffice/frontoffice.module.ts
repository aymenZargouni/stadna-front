import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { FrontofficeRoutingModule } from './frontoffice-routing.module';
import { HomeComponent } from './pages/home/home.component';
import { StadiumsComponent } from './pages/stadiums/stadiums.component';
import { TeamsComponent } from './pages/teams/teams.component';
import { TournamentsComponent } from './pages/tournaments/tournaments.component';
import { StoreComponent } from './pages/store/store.component';
import { NewsComponent } from './pages/news/news.component';
import { ForumComponent } from './pages/forum/forum.component';
import { GamesComponent } from './pages/games/games.component';
import { GamePlayComponent } from './pages/games/game-play/game-play.component';
import { FantasyListComponent } from './pages/games/fantasy-list/fantasy-list.component';
import { SquadBuilderComponent } from './pages/games/squad-builder/squad-builder.component';
import { SharedModule } from '../shared/shared.module';
import { WishlistComponent } from './pages/store/whishlist/whishlist.component';
import { ProductDetailComponent } from './pages/store/product-detail/product-detail.component';
import { CartComponent } from './pages/store/cart/cart.component';
import { AuthModule } from '../auth/auth.module';
import { RecommendedProductsComponent } from './pages/store/recommended-products/recommended-products.component';

@NgModule({
  declarations: [
    HomeComponent,
    StadiumsComponent,
    TeamsComponent,
    TournamentsComponent,
    StoreComponent,
    NewsComponent,
    ForumComponent,
    GamesComponent,
    GamePlayComponent,
    FantasyListComponent,
    SquadBuilderComponent,
    WishlistComponent,
    ProductDetailComponent,
    CartComponent,
    RecommendedProductsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    FrontofficeRoutingModule,
    SharedModule,
    AuthModule 
  ]
})
export class FrontofficeModule { }
