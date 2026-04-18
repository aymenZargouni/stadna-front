export interface Stadium {
  id?: number;
  name: string;
  location: string;
  latitude: number;
  longitude: number;
  capacity?: number;
  pricePerHour?: number;
  openingTime?: string;
  closingTime?: string;
  surfaceType?: string;
  imageUrl?: string;
  isActive?: boolean;
}
