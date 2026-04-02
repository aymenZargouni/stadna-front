import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-admin-settings',
  templateUrl: './admin-settings.component.html',
  styleUrl: './admin-settings.component.css'
})
export class AdminSettingsComponent implements OnInit {
  settings = [
    { label: 'Platform Name', value: 'Stadna', editable: true },
    { label: 'Support Email', value: 'support@stadna.com', editable: true },
    { label: 'Default Currency', value: 'USD', editable: true },
    { label: 'Platform URL', value: 'https://stadna.com', editable: false },
    { label: 'Max Teams Per User', value: '5', editable: true }
  ];

  ngOnInit(): void {
  }
}
