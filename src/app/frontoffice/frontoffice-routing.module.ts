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
import { SkillChallengesComponent } from './pages/games/skill-challenges/skill-challenges.component';
import { SkillChallengePlayComponent } from './pages/games/skill-challenge-play/skill-challenge-play.component';
import { TransferWindowComponent } from './pages/games/transfer-window/transfer-window.component';
import { TradeWindowComponent } from './pages/games/trade-window/trade-window.component';
import { VarProComponent } from './pages/var-pro/var-pro.component';
import { FreekickChallengesComponent } from './pages/games/freekick-challenges/freekick-challenges.component';
import { FreekickPlayComponent } from './pages/games/freekick-play/freekick-play.component';

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'stadiums', component: StadiumsComponent },
  { path: 'teams', component: TeamsComponent },
  { path: 'tournaments', component: TournamentsComponent },
  { path: 'store', component: StoreComponent },
  { path: 'news', component: NewsComponent },
  { path: 'forum', component: ForumComponent },
  { path: 'games', component: GamesComponent },
  { path: 'games/fantasy', component: FantasyListComponent },
  { path: 'games/skill-challenges', component: SkillChallengesComponent },
  { path: 'games/skill-challenges/:id/play', component: SkillChallengePlayComponent },
  { path: 'games/:id/play', component: GamePlayComponent },
  { path: 'games/:id/squad', component: SquadBuilderComponent },
  { path: 'games/:id/transfers', component: TransferWindowComponent },
  { path: 'games/:id/trades', component: TradeWindowComponent },
  { path: 'games/freekick', component: FreekickChallengesComponent },
  { path: 'games/freekick/:id/play', component: FreekickPlayComponent },
  { path: 'var-pro', component: VarProComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FrontofficeRoutingModule { }
