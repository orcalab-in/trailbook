export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  href?: string;
}

export interface MapViewProps {
  markers: MapMarker[];
  className?: string;
  /** Called when a marker's popup "view" link is clicked, in addition to
   * the link itself navigating (lets a caller close a mobile sheet, etc.). */
  onMarkerSelect?: (id: string) => void;
}
