import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { ChatModule } from './components/chat/chat.module';
import { FantasyCountdownComponent } from './components/fantasy-countdown/fantasy-countdown.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    HttpClientModule,
    ChatModule,
    FantasyCountdownComponent
  ],
  exports: [
    HttpClientModule,
    ChatModule,
    FantasyCountdownComponent
  ]
})
export class SharedModule { }
