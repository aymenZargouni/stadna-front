import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { ChatModule } from './components/chat/chat.module';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    HttpClientModule,
    ChatModule
  ],
  exports: [
    HttpClientModule,
    ChatModule
  ]
})
export class SharedModule { }
