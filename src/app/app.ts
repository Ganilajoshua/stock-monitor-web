import { Component } from '@angular/core';
import { Dashboard } from './dashboard/dashboard';

@Component({
  imports: [Dashboard],
  selector: 'app-root',
  styleUrl: './app.scss',
  template: '<stock-dashboard />',
})
export class App {}
