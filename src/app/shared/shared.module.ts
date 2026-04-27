import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { FantasyCountdownComponent } from './components/fantasy-countdown/fantasy-countdown.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    HttpClientModule,
    FantasyCountdownComponent
  ],
  exports: [
    HttpClientModule,
    FantasyCountdownComponent
  ]
})
export class SharedModule { }
