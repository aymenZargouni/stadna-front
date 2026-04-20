import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../auth/guards/auth.guard';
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
import { WishlistComponent } from './pages/store/whishlist/whishlist.component';
import { ProductDetailComponent } from './pages/store/product-detail/product-detail.component';
import { CartComponent } from './pages/store/cart/cart.component';
import { CheckoutComponent } from './pages/store/checkout/checkout.component';

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'stadiums', component: StadiumsComponent },
  { path: 'teams', component: TeamsComponent },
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
