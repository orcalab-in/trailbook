import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  route("auth/sign-up", "./routes/auth/sign-up.tsx"),
  route("auth/sign-in", "./routes/auth/sign-in.tsx"),
  route("auth/sign-out", "./routes/auth/sign-out.tsx"),
  layout("./routes/app-layout.tsx", [
    index("./routes/home.tsx"),
    route("trips", "./routes/trips/index.tsx"),
    route("trips/new", "./routes/trips/new.tsx"),
    route("trips/:tripId", "./routes/trips/trip.tsx"),
    route("trips/:tripId/edit", "./routes/trips/edit.tsx"),
    route("trips/:tripId/itinerary", "./routes/trips/itinerary.tsx"),
    route("trips/:tripId/itinerary/new", "./routes/trips/itinerary-new.tsx"),
    route("trips/:tripId/itinerary/:itemId/edit", "./routes/trips/itinerary-edit.tsx"),
    route("explore", "./routes/explore/index.tsx"),
    route("explore/places/new", "./routes/explore/place-new.tsx"),
    route("explore/places/:placeId", "./routes/explore/place.tsx"),
    route("explore/places/:placeId/edit", "./routes/explore/place-edit.tsx"),
    route("explore/must-try", "./routes/explore/must-try.tsx"),
    route("explore/must-try/new", "./routes/explore/must-try-new.tsx"),
    route("explore/must-try/:itemId/edit", "./routes/explore/must-try-edit.tsx"),
    route("bucket-list", "./routes/bucket-list.tsx"),
    route("more", "./routes/more/layout.tsx", [
      index("./routes/more/index.tsx"),
      route("expenses", "./routes/more/expenses.tsx"),
      route("gear", "./routes/more/gear.tsx"),
      route("journal", "./routes/more/journal.tsx"),
      route("templates", "./routes/more/templates.tsx"),
      route("settings", "./routes/more/settings.tsx"),
      route("export", "./routes/more/export.tsx"),
    ]),
  ]),
] satisfies RouteConfig;
