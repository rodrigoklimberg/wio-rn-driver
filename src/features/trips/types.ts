export interface TripLocation {
  id: number | null;
  name: string | null;
  street: string | null;
  street2: string | null;
  city: string | null;
  state_name: string | null;
  country_name: string | null;
  mobile: string | null;
  contact_person: string | null;
  pickup_window: string | null;
  delivery_window: string | null;
  coordinates: [number, number] | null;
}

export type TripState = 'assigned' | 'on_trip' | 'completed' | 'cancelled';

export interface Trip {
  id: number;
  name: string;
  state: TripState;
  state_label: string | null;
  trip_date: string | null;
  loading_time?: string | null;
  order_id: number | null;
  order_name: string | null;
  order_weight_in_origin: number | null;
  order_material: string | null;
  vehicle_id: number | null;
  vehicle_name: string | null;
  total_amount: number | null;
  currency_id: number | null;
  currency_name: string | null;
  notes: string | null;
  order_notes: string | null;
  deca_qr_url?: string | null;
  deca_extra_trips_enabled?: boolean | null;
  attachments?: AttachmentItem[];
  origin_trip_location: TripLocation | null;
  destination_trip_location: TripLocation | null;
  origin_location_name?: string;
  destination_location_name?: string;
}

export interface MyTripsResponse {
  code: number;
  message: string;
  data: {
    trips: Trip[];
    total: number;
  };
}

export interface TripDetailResponse {
  code: number;
  message: string;
  data: Trip;
}

export interface AttachmentItem {
  id: number;
  name: string;
}
