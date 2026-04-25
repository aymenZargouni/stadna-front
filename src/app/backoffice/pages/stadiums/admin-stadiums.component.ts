import { Component } from '@angular/core';
import { StadiumService } from '../../../shared/services/stadium.service';
import { Stadium, CreateStadiumRequest } from '../../../shared/models/stadium.model';

@Component({
  selector: 'app-admin-stadiums',
  templateUrl: './admin-stadiums.component.html',
  styleUrl: './admin-stadiums.component.css'
})
export class AdminStadiumsComponent {
  stadiums: Stadium[] = [];
  filteredStadiums: Stadium[] = [];
  isLoading = false;
  showEditForm = false;
  editingStadium: Stadium | null = null;
  
  // Search and filter
  searchQuery = '';
  statusFilter = 'all'; // 'all', 'active', 'inactive'
  
  // Edit form data
  editStadiumData: CreateStadiumRequest = {
    name: '',
    location: '',
    capacity: 0,
    pricePerHour: 0,
    openingTime: '08:00',
    closingTime: '22:00',
    surfaceType: '',
    imageUrl: ''
  };

  constructor(private stadiumService: StadiumService) {
    console.log('AdminStadiumsComponent initialized');
  }

  ngOnInit() {
    console.log('AdminStadiumsComponent ngOnInit called');
    this.loadAllStadiums();
  }

  loadAllStadiums() {
    console.log('loadAllStadiums called');
    this.isLoading = true;
    this.stadiumService.getAllStadiumsWithInactive().subscribe({
      next: (data) => {
        console.log('Stadiums loaded:', data);
        this.stadiums = data;
        this.applyFilters();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading stadiums:', error);
        this.isLoading = false;
      }
    });
  }

  applyFilters() {
    let filtered = [...this.stadiums];
    
    // Apply search filter
    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase().trim();
      filtered = filtered.filter(stadium => 
        stadium.name.toLowerCase().includes(query) ||
        stadium.location.toLowerCase().includes(query)
      );
    }
    
    // Apply status filter
    if (this.statusFilter === 'active') {
      filtered = filtered.filter(stadium => stadium.isActive);
    } else if (this.statusFilter === 'inactive') {
      filtered = filtered.filter(stadium => stadium.isActive === false);
    }
    
    this.filteredStadiums = filtered;
  }

  onSearchChange() {
    this.applyFilters();
  }

  onStatusFilterChange() {
    this.applyFilters();
  }

  openEditForm(stadium: Stadium) {
    this.editingStadium = stadium;
    this.editStadiumData = {
      name: stadium.name || '',
      location: stadium.location || '',
      capacity: stadium.capacity || 0,
      pricePerHour: stadium.pricePerHour || 0,
      openingTime: stadium.openingTime || '08:00',
      closingTime: stadium.closingTime || '22:00',
      surfaceType: stadium.surfaceType || '',
      imageUrl: stadium.imageUrl || ''
    };
    this.showEditForm = true;
  }

  closeEditForm() {
    this.showEditForm = false;
    this.editingStadium = null;
    this.resetEditForm();
  }

  resetEditForm() {
    this.editStadiumData = {
      name: '',
      location: '',
      capacity: 0,
      pricePerHour: 0,
      openingTime: '08:00',
      closingTime: '22:00',
      surfaceType: '',
      imageUrl: ''
    };
  }

  updateStadium() {
    if (!this.editingStadium || !this.editingStadium.id) {
      alert('No stadium selected for editing.');
      return;
    }

    if (!this.editStadiumData.name || !this.editStadiumData.location || this.editStadiumData.capacity <= 0 || this.editStadiumData.pricePerHour <= 0) {
      alert('Please fill in all required fields (name, location, capacity, price per hour)');
      return;
    }

    this.isLoading = true;
    
    // If stadium is inactive, activate first, update, then deactivate again
    if (!this.editingStadium.isActive) {
      this.stadiumService.restoreStadium(this.editingStadium.id).subscribe({
        next: () => {
          this.performAdminUpdate();
        },
        error: (error) => {
          console.error('Error activating stadium for update:', error);
          this.isLoading = false;
          alert('Error updating stadium. Could not activate stadium for update.');
        }
      });
    } else {
      this.performAdminUpdate();
    }
  }

  performAdminUpdate() {
    this.stadiumService.updateStadium(this.editingStadium!.id!, this.editStadiumData).subscribe({
      next: (updatedStadium) => {
        // If it was originally inactive, deactivate it again
        if (!this.editingStadium!.isActive) {
          this.stadiumService.deleteStadium(this.editingStadium!.id!).subscribe({
            next: () => {
              this.loadAllStadiums(); // Reload to get fresh data
              this.closeEditForm();
              this.isLoading = false;
              alert('Stadium updated successfully!');
            },
            error: (error) => {
              console.error('Error deactivating stadium after update:', error);
              this.loadAllStadiums();
              this.closeEditForm();
              this.isLoading = false;
              alert('Stadium updated successfully! (Note: Stadium is now active)');
            }
          });
        } else {
          this.loadAllStadiums();
          this.closeEditForm();
          this.isLoading = false;
          alert('Stadium updated successfully!');
        }
      },
      error: (error) => {
        console.error('Error updating stadium:', error);
        this.isLoading = false;
        alert('Error updating stadium. Please try again.');
      }
    });
  }

  softDeleteStadium(stadium: Stadium) {
    if (!stadium.id) return;
    
    if (stadium.isActive) {
      if (confirm(`Are you sure you want to deactivate "${stadium.name}"?`)) {
        this.isLoading = true;
        this.stadiumService.deleteStadium(stadium.id).subscribe({
          next: () => {
            this.loadAllStadiums();
            this.isLoading = false;
            alert('Stadium deactivated successfully!');
          },
          error: (error) => {
            console.error('Error deactivating stadium:', error);
            this.isLoading = false;
            alert('Error deactivating stadium. Please try again.');
          }
        });
      }
    } else {
      // Activate the stadium
      if (confirm(`Are you sure you want to activate "${stadium.name}"?`)) {
        this.isLoading = true;
        this.stadiumService.restoreStadium(stadium.id).subscribe({
          next: () => {
            this.loadAllStadiums();
            this.isLoading = false;
            alert('Stadium activated successfully!');
          },
          error: (error) => {
            console.error('Error activating stadium:', error);
            this.isLoading = false;
            alert('Error activating stadium. Please try again.');
          }
        });
      }
    }
  }

  hardDeleteStadium(stadium: Stadium) {
    if (!stadium.id) return;
    
    if (confirm(`⚠️ PERMANENT DELETE WARNING ⚠️\n\nAre you absolutely sure you want to permanently delete "${stadium.name}"?\n\nThis action cannot be undone!`)) {
      if (confirm(`This is your final confirmation. Delete "${stadium.name}" permanently?`)) {
        this.isLoading = true;
        this.stadiumService.hardDeleteStadium(stadium.id).subscribe({
          next: () => {
            this.loadAllStadiums();
            this.isLoading = false;
            alert('Stadium permanently deleted successfully!');
          },
          error: (error) => {
            console.error('Error deleting stadium:', error);
            this.isLoading = false;
            alert('Error deleting stadium. Please try again.');
          }
        });
      }
    }
  }
}
