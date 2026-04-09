import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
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
import { ArbitrageComponent } from './pages/arbitrage/arbitrage/arbitrage.component'; 
import { SponsorComponent } from './pages/sponsor/sponsor.component'; 

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'stadiums', component: StadiumsComponent },
  { path: 'teams', component: TeamsComponent },
  { path: 'tournaments', component: TournamentsComponent },
  { path: 'store', component: StoreComponent },
  { path: 'news', component: NewsComponent },
  { path: 'forum', component: ForumComponent },
  { path: 'games/fantasy', component: FantasyListComponent },
  { path: 'games/:id/play', component: GamePlayComponent },
  { path: 'games/:id/squad', component: SquadBuilderComponent },
  { path: 'arbitrage', component: ArbitrageComponent },
  { path: 'sponsor', component: SponsorComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FrontofficeRoutingModule { }
