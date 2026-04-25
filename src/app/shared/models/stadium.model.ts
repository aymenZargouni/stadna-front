export interface Stadium {
  id?: number;
  name: string;
  location: string;
  capacity: number;
  pricePerHour: number;
  openingTime: string;
  closingTime: string;
  surfaceType?: string;
  imageUrl?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateStadiumRequest {
  name: string;
  location: string;
  capacity: number;
  pricePerHour: number;
  openingTime: string;
  closingTime: string;
  surfaceType?: string;
  imageUrl?: string;
}
