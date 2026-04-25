import { Component } from '@angular/core';
import { StadiumService } from '../../../shared/services/stadium.service';
import { Stadium, CreateStadiumRequest } from '../../../shared/models/stadium.model';
import { AuthService } from '../../../auth/services/auth.service';
import { DialogService } from '../../../shared/services/dialog.service';

@Component({
  selector: 'app-my-stadiums',
  templateUrl: './my-stadiums.component.html',
  styleUrl: './my-stadiums.component.css'
})
export class MyStadiumsComponent {
  stadiums: Stadium[] = [];
  showCreateForm = false;
  showEditForm = false;
  isLoading = false;
  editingStadium: Stadium | null = null;
  
  newStadium: CreateStadiumRequest = {
    name: '',
    location: '',
    capacity: 0,
    pricePerHour: 0,
    openingTime: '08:00',
    closingTime: '22:00',
    surfaceType: '',
    imageUrl: ''
  };

  constructor(
    private stadiumService: StadiumService, 
    private authService: AuthService,
    private dialogService: DialogService
  ) {}

  ngOnInit() {
    this.loadMyStadiums();
  }

  get canCreateStadium(): boolean {
    return this.authService.isAuthenticated && this.authService.role === 'STADIUM_OWNER';
  }

  loadMyStadiums() {
    if (!this.canCreateStadium) {
      return;
    }
    
    this.isLoading = true;
    this.stadiumService.getAllStadiumsWithInactive().subscribe({
      next: (data) => {
        // Filter stadiums by current user ID (assuming backend will handle this filtering)
        // For now, we'll show all stadiums, but this should be updated to filter by owner
        this.stadiums = data;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading my stadiums:', error);
        this.isLoading = false;
      }
    });
  }

  toggleCreateForm() {
    if (!this.canCreateStadium) {
      this.dialogService.alert('You must be logged in as a Stadium Owner to create stadiums.', 'Access Denied', 'warning');
      return;
    }
    this.showCreateForm = !this.showCreateForm;
    if (!this.showCreateForm) {
      this.resetForm();
    }
    this.closeEditForm();
  }

  openEditForm(stadium: Stadium) {
    console.log('Edit stadium data:', stadium);
    
    this.editingStadium = stadium;
    this.newStadium = {
      name: stadium.name || '',
      location: stadium.location || '',
      capacity: stadium.capacity || 0,
      pricePerHour: stadium.pricePerHour || 0,
      openingTime: stadium.openingTime || '08:00',
      closingTime: stadium.closingTime || '22:00',
      surfaceType: stadium.surfaceType || '',
      imageUrl: stadium.imageUrl || ''
    };
    
    console.log('Form data prepared:', this.newStadium);
    
    this.showEditForm = true;
    this.showCreateForm = false;
    
    console.log('Show edit form:', this.showEditForm);
  }

  closeEditForm() {
    this.showEditForm = false;
    this.editingStadium = null;
    this.resetForm();
  }

  createStadium() {
    if (!this.newStadium.name || !this.newStadium.location || this.newStadium.capacity <= 0 || this.newStadium.pricePerHour <= 0) {
      this.dialogService.alert('Please fill in all required fields (name, location, capacity, price per hour)', 'Missing Information', 'warning');
      return;
    }

    this.isLoading = true;
    this.stadiumService.createStadium(this.newStadium).subscribe({
      next: (createdStadium) => {
        this.stadiums.push(createdStadium);
        this.showCreateForm = false;
        this.resetForm();
        this.isLoading = false;
        this.dialogService.alert('Stadium created successfully!', 'Success', 'success');
      },
      error: (error) => {
        console.error('Error creating stadium:', error);
        this.isLoading = false;
        this.dialogService.alert('Error creating stadium. Please try again.', 'Error', 'error');
      }
    });
  }

  updateStadium() {
    if (!this.editingStadium || !this.editingStadium.id) {
      this.dialogService.alert('No stadium selected for editing.', 'Error', 'error');
      return;
    }

    if (!this.newStadium.name || !this.newStadium.location || this.newStadium.capacity <= 0 || this.newStadium.pricePerHour <= 0) {
      this.dialogService.alert('Please fill in all required fields (name, location, capacity, price per hour)', 'Missing Information', 'warning');
      return;
    }

    console.log('Updating stadium:', this.editingStadium.id, this.newStadium);

    this.isLoading = true;
    
    // If stadium is inactive, we need to activate it first, update, then deactivate again
    if (!this.editingStadium.isActive) {
      // Step 1: Activate the stadium
      this.stadiumService.restoreStadium(this.editingStadium.id).subscribe({
        next: (activatedStadium) => {
          console.log('Stadium activated, now updating...');
          // Step 2: Update the stadium
          this.performUpdate();
        },
        error: (error) => {
          console.error('Error activating stadium for update:', error);
          this.isLoading = false;
          this.dialogService.alert('Error updating stadium. Could not activate stadium for update.', 'Update Failed', 'error');
        }
      });
    } else {
      // Stadium is already active, just update directly
      this.performUpdate();
    }
  }

  performUpdate() {
    this.stadiumService.updateStadium(this.editingStadium!.id!, this.newStadium).subscribe({
      next: (updatedStadium) => {
        console.log('Stadium updated successfully');
        
        // Step 3: If it was originally inactive, deactivate it again
        if (!this.editingStadium!.isActive) {
          this.stadiumService.deleteStadium(this.editingStadium!.id!).subscribe({
            next: () => {
              console.log('Stadium deactivated again');
              // Get the final stadium data
              this.stadiumService.getStadiumByIdWithInactive(this.editingStadium!.id!).subscribe({
                next: (finalStadium) => {
                  const index = this.stadiums.findIndex(s => s.id === finalStadium.id);
                  if (index !== -1) {
                    this.stadiums[index] = finalStadium;
                  }
                  this.closeEditForm();
                  this.isLoading = false;
                  this.dialogService.alert('Stadium updated successfully!', 'Success', 'success');
                },
                error: (error) => {
                  // Fallback: use the updated stadium data but mark as inactive
                  const index = this.stadiums.findIndex(s => s.id === updatedStadium.id);
                  if (index !== -1) {
                    this.stadiums[index] = { ...updatedStadium, isActive: false };
                  }
                  this.closeEditForm();
                  this.isLoading = false;
                  this.dialogService.alert('Stadium updated successfully!', 'Success', 'success');
                }
              });
            },
            error: (error) => {
              console.error('Error deactivating stadium after update:', error);
              // Update succeeded but deactivation failed - still show success
              const index = this.stadiums.findIndex(s => s.id === updatedStadium.id);
              if (index !== -1) {
                this.stadiums[index] = updatedStadium;
              }
              this.closeEditForm();
              this.isLoading = false;
              this.dialogService.alert('Stadium updated successfully! (Note: Stadium is now active)', 'Success', 'success');
            }
          });
        } else {
          // Stadium was already active, just finish
          const index = this.stadiums.findIndex(s => s.id === updatedStadium.id);
          if (index !== -1) {
            this.stadiums[index] = updatedStadium;
          }
          this.closeEditForm();
          this.isLoading = false;
          this.dialogService.alert('Stadium updated successfully!', 'Success', 'success');
        }
      },
      error: (error) => {
        console.error('Error updating stadium:', error);
        this.isLoading = false;
        this.dialogService.alert('Error updating stadium. Please try again.', 'Update Failed', 'error');
      }
    });
  }

  resetForm() {
    this.newStadium = {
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

  async toggleStadiumStatus(stadium: Stadium) {
    if (!stadium.id) return;
    
    if (stadium.isActive) {
      // Deactivate: use soft delete
      const confirmed = await this.dialogService.confirm(`Are you sure you want to deactivate "${stadium.name}"?`, 'Deactivate Stadium', { type: 'warning' });
      if (confirmed) {
        this.isLoading = true;
        this.stadiumService.deleteStadium(stadium.id).subscribe({
          next: () => {
            const index = this.stadiums.findIndex(s => s.id === stadium.id);
            if (index !== -1) {
              this.stadiums[index] = { ...stadium, isActive: false };
            }
            this.isLoading = false;
            this.dialogService.alert('Stadium deactivated successfully!', 'Deactivated', 'success');
          },
          error: (error) => {
            console.error('Error deactivating stadium:', error);
            this.isLoading = false;
            this.dialogService.alert('Error deactivating stadium. Please try again.', 'Error', 'error');
          }
        });
      }
    } else {
      // Activate: use restore
      const confirmed = await this.dialogService.confirm(`Are you sure you want to activate "${stadium.name}"?`, 'Activate Stadium', { type: 'confirm' });
      if (confirmed) {
        this.isLoading = true;
        this.stadiumService.restoreStadium(stadium.id).subscribe({
          next: (restoredStadium) => {
            const index = this.stadiums.findIndex(s => s.id === stadium.id);
            if (index !== -1) {
              this.stadiums[index] = restoredStadium;
            }
            this.isLoading = false;
            this.dialogService.alert('Stadium activated successfully!', 'Activated', 'success');
          },
          error: (error) => {
            console.error('Error activating stadium:', error);
            this.isLoading = false;
            this.dialogService.alert('Error activating stadium. Please try again.', 'Error', 'error');
          }
        });
      }
    }
  }

  async permanentDeleteStadium(stadium: Stadium) {
    if (!stadium.id) return;
    
    const confirmed1 = await this.dialogService.confirm(
      `⚠️ PERMANENT DELETE WARNING ⚠️\n\nAre you absolutely sure you want to permanently delete "${stadium.name}"?\n\nThis action cannot be undone!`,
      'Permanent Delete',
      { type: 'error', confirmText: 'I Understand, Continue' }
    );

    if (confirmed1) {
      const confirmed2 = await this.dialogService.confirm(
        `This is your final confirmation. Delete "${stadium.name}" permanently?`,
        'Final Warning',
        { type: 'error', confirmText: 'Permanently Delete' }
      );

      if (confirmed2) {
        this.isLoading = true;
        this.stadiumService.hardDeleteStadium(stadium.id).subscribe({
          next: () => {
            this.stadiums = this.stadiums.filter(s => s.id !== stadium.id);
            this.isLoading = false;
            this.dialogService.alert('Stadium permanently deleted successfully!', 'Deleted', 'success');
          },
          error: (error) => {
            console.error('Error deleting stadium:', error);
            this.isLoading = false;
            this.dialogService.alert('Error deleting stadium. Please try again.', 'Error', 'error');
          }
        });
      }
    }
  }
}
