import type { Country } from './country';
import type { TransportStatus } from './transportStatus';

// Mirrors the API's transport: the dataset's eight fields, under their own names.
export interface Transport {
  id: string;
  vehicle_plate: string;
  from_location: string;
  to_location: string;
  driver_name: string;
  status: TransportStatus;
  scheduled_at: string;
  country: Country;
}
