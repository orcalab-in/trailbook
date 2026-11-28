import { MapPinOff } from "lucide-react";
import { useRouteLoaderData } from "react-router";

import type { loader as rootLoader } from "~/root";

import { MapboxMapView } from "./MapboxMapView";
import type { MapViewProps } from "./types";

/** Map provider abstraction (spec 7.7: "Map provider must be abstracted").
 * Mapbox is the only implementation today; swapping providers means
 * swapping what this component renders, not touching any caller. Falls
 * back to a plain message when MAPBOX_PUBLIC_TOKEN isn't configured,
 * rather than a broken or fake map. */
export function MapView({ className, ...props }: MapViewProps) {
  const rootData = useRouteLoaderData<typeof rootLoader>("root");
  const token = rootData?.env.MAPBOX_PUBLIC_TOKEN;

  if (!token) {
    return (
      <div
        className={`border-border bg-surface-elevated text-muted-foreground flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-8 text-center text-sm ${className ?? ""}`}
      >
        <MapPinOff aria-hidden="true" className="size-6" />
        Map view isn&apos;t configured on this deployment.
      </div>
    );
  }

  return <MapboxMapView {...props} className={className} accessToken={token} />;
}
