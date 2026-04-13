import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NavbarComponent } from './frontoffice/layout/navbar/navbar.component';
import { FooterComponent } from './frontoffice/layout/footer/footer.component';
import { SharedModule } from './shared/shared.module';
import { AuthTokenInterceptor } from './auth/interceptors/auth-token.interceptor';
import { AuthModule } from './auth/auth.module';
import { CartAddFeedbackComponent } from './shared/components/cart-add-feedback/cart-add-feedback.component';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    FooterComponent,
    CartAddFeedbackComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    ReactiveFormsModule,
    RouterModule,
    AppRoutingModule,
    SharedModule,
    AuthModule
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthTokenInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
