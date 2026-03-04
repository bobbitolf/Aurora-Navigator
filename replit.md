# Alaska RV Rent Companion App

## Overview
Premium companion app for Alaska RV Rent — an RV rental company in Anchorage, Alaska. Built as an Expo React Native app with the "Alaska Aurora" dark design system.

## Tech Stack
- **Frontend**: Expo (SDK 54), React Native, Expo Router (file-based routing)
- **State**: AsyncStorage for persistence, React Context for auth + bookings
- **Fonts**: Outfit (headers), DM Sans (body)
- **Styling**: StyleSheet with Alaska Aurora design system (dark theme, glassmorphism)
- **Maps**: react-native-maps@1.18.0 (native), custom web fallback (RouteMap.web.tsx)
- **Backend**: Express on port 5000 (landing page + API shell)
- **Frontend Dev Server**: Expo on port 8081

## Architecture
```
app/
  _layout.tsx          # Root layout: fonts, providers (Auth, Booking, Query, Keyboard)
  index.tsx            # Auth router: redirects to onboarding/auth/tabs
  onboarding.tsx       # 5-slide horizontal swipe onboarding
  auth.tsx             # Sign up / Sign in screen
  (tabs)/
    _layout.tsx        # 5-tab navigation (Home, Explore, Planner, Events, Profile)
    index.tsx          # Dashboard with booking data, countdown, vehicle cards
    explore.tsx        # Route engine, map, comparison, weather + aurora tracker
    planner.tsx        # Campgrounds + Itinerary builder (top-level toggle)
    events.tsx         # Events & Activities calendar (calendar/category/wildlife views)
    profile.tsx        # Settings + Social view (photos, stories, tips, reviews, badges)

components/
  AuroraBackground.tsx    # Animated aurora borealis gradient background
  StarField.tsx           # Parallax twinkling star particles
  GlassCard.tsx           # Glassmorphism card component
  VehicleCard.tsx         # RV vehicle card with 3D flip animation
  TripCountdown.tsx       # Animated trip countdown timer
  BookingStatusTracker.tsx # Booking progress bar
  QuickActions.tsx        # Quick action buttons
  ActivityFeed.tsx        # Recent activity feed
  RouteMap.tsx            # Native MapView with polylines, markers
  RouteMap.web.tsx        # Web fallback: animated route lines
  RouteDetailCard.tsx     # Route detail with tabs (Overview, Segments, Gas, POIs)
  RouteComparison.tsx     # Side-by-side route comparison table
  ElevationProfile.tsx    # Visual elevation chart
  CampgroundCard.tsx      # Campground card (amenities, availability, match score)
  CampgroundDetail.tsx    # Full campground detail view (stats, amenities, reviews)
  CampgroundComparison.tsx # Side-by-side campground comparison table
  WeatherAuroraView.tsx   # Weather, Aurora tracker, Daylight hours (3 sub-views)
  ItineraryBuilder.tsx    # Trip planner with 5 pre-built itineraries, day cards, cost breakdown
  SocialView.tsx          # Social hub: photos, stories, tips, reviews, badges, stats
  ErrorBoundary.tsx       # Error boundary wrapper
  ErrorFallback.tsx       # Error fallback UI

contexts/
  AuthContext.tsx       # Auth state management (AsyncStorage-backed)
  BookingContext.tsx    # Booking state management (user-scoped, AsyncStorage-backed)

lib/
  types.ts             # TypeScript interfaces
  data.ts              # Fleet data (4 vehicles), demo booking/activity generators
  routes-data.ts       # 6 Alaska highway routes with segments, gas, POIs, elevation
  parks-data.ts        # 6 parks, 12 campgrounds with amenities, availability, reviews, match scoring
  events-data.ts       # 14 events, 4 salmon runs, 5 wildlife seasons (May–Sep 2026)
  weather-data.ts      # 6 location forecasts, aurora data, 6 viewing spots, daylight data
  itinerary-data.ts    # 5 pre-built itineraries with day-by-day stops, costs, routes
  social-data.ts       # Photos, stories, tips, reviews, badges, stats, traveler of month
  query-client.ts      # React Query configuration

constants/
  colors.ts            # Alaska Aurora color palette
```

## Design System — "Alaska Aurora"
- Dark theme (midnight sky aesthetic)
- Colors: midnight (#0B1120), aurora green (#00E89D), aurora purple (#8B5CF6), aurora blue (#38BDF8)
- Glassmorphism cards with semi-transparent backgrounds
- Animated aurora gradient backgrounds
- Rounded corners, smooth transitions

## Fleet Data
- Denali Explorer (Class A, $249/day, sleeps 6, 38ft)
- Glacier Cruiser (Class C, $199/day, sleeps 4, 25ft)
- Tundra Scout (Truck Camper, $169/day, sleeps 2, 11ft)
- Aurora Van (Campervan, $149/day, sleeps 2, 19ft)

## Route Engine (6 Highways)
- Parks Highway (AK-3): Anchorage→Fairbanks, 360mi, RV Easy
- Seward Highway (AK-1/9): Anchorage→Seward, 125mi, Scenic Byway
- Sterling Highway (AK-1): Tern Lake→Homer, 142mi
- Glenn Highway (AK-1): Anchorage→Glennallen, 189mi, Scenic Byway, RV Moderate
- Richardson Highway (AK-4): Glennallen→Valdez, 115mi, RV Challenging
- Kenai Spur Highway: Sterling→Captain Cook SRA, 35mi, RV Very Easy

## Parks & Campgrounds Database
6 parks with 12 campgrounds:
- **Denali NP**: Riley Creek (147 sites, $33, full hookups), Savage River (33 sites, $28), Teklanika (53 sites, $25, tent-only)
- **Kenai Fjords NP**: Exit Glacier (12 sites, $20, tent-only, first-come)
- **Chugach SP**: Eklutna Lake (50 sites, $20), Bird Creek (28 sites, $25)
- **Matanuska Glacier**: Glacier State Rec (12 sites, $20), Long Lake (9 sites, $15)
- **Wrangell-St. Elias**: Copper Center (40 sites, $40, full hookups, WiFi)
- **Kenai NWR**: Russian River (83 sites, $28, salmon fishing), Hidden Lake (44 sites, $15), Skilak Lake (30 sites, $15)

Features: amenity icons (hookups/dump/wifi/cell/pets/showers/etc), live-feel availability dots (green/yellow/red), "perfect match" scoring based on TravelStyle (adventure/comfort/budget/family), "Near Your Route" smart filter, campground comparison tool, reviews, reservation links.

## Booking System
- User-scoped data (AsyncStorage keyed by userId)
- Demo booking auto-created on first login (Glacier Cruiser, 7-day Parks Highway trip)
- Status tracking: Confirmed → Pickup → On Road → Return → Completed
- Activity feed with status changes, payments, reminders

## Events & Activities Calendar
14 events across May–September 2026:
- **Festivals**: Midnight Sun (Fairbanks, Jun 21), Alaska State Fair (Palmer, Aug 22–Sep 2), Bear Paw (Eagle River, Jul), Girdwood Forest Fair (Jul 4), Talkeetna Bluegrass (Aug)
- **Fishing**: Seward Silver Salmon Derby (Aug), Homer Jackpot Halibut Derby (all summer)
- **Wildlife**: Bear viewing (Jul–Sep), Whale watching (May–Sep, Kenai Fjords)
- **Markets**: Anchorage, Talkeetna, Homer Saturday markets (all summer)
- **Celebrations**: 4th of July statewide, Summer Solstice

Features: Calendar view (month strip May–Sep), Category view (7 categories), Wildlife view (5 species season cards + salmon run timeline), "Near Your Route" filter, urgency badges (Don't Miss/Popular/All Summer), expandable event cards with tips, route tags.

Salmon Run Calendar: King (June), Sockeye (July), Pink (July), Silver (August) with river locations.

Wildlife Seasons: Whales, Bears, Moose, Eagles, Puffins with month activity bars and best viewing tips.

## Weather + Northern Lights Tracker
Weather data for 6 locations: Anchorage, Fairbanks, Seward, Homer, Denali Park, Valdez.

3 sub-views in Explore tab:
- **Weather**: Location cards with current conditions, 7-day forecasts (expandable), sunrise/sunset, daylight hours, RV wind/rain warnings
- **Aurora**: Animated probability ring (Apple Watch style), KP index gauge with color gradient (0-9 scale), 7-day aurora forecast, best viewing time badge, 6 paved-access viewing spots (Cleary Summit, Murphy Dome, Ester Dome, Hatcher Pass, Turnagain Arm, Broad Pass)
- **Daylight**: Animated daylight bars for Anchorage & Fairbanks (May–Sep), showing 17-22h of summer light, midnight sun tips

Route-aware filtering: select a route to see weather for locations along that highway.

## Trip Planner + Itinerary Builder
Planner tab now has top-level toggle: Campgrounds | Itineraries.

5 pre-built itineraries:
- **Classic Denali** (5 days, 720 mi, $905): Anchorage → Talkeetna → Denali → Fairbanks → return
- **Kenai Explorer** (7 days, 540 mi, $1,140): Anchorage → Seward → Homer → return via Sterling Hwy
- **The Grand Loop** (14 days, 1,400 mi, $2,650): Full circuit: Glenn → Richardson → Valdez → Seward → Homer → Parks → Denali → Fairbanks
- **Quick Seward Escape** (3 days, 260 mi, $470): Weekend trip: Seward Hwy → Exit Glacier → Kenai Fjords
- **Northern Lights Hunter** (5 days, 780 mi, $820): Late Aug–Sep aurora chase: Denali → Fairbanks viewing spots

Each itinerary has: day-by-day cards (expandable), timeline stops with icons, cost breakdown (fuel/camping/activities bar chart), overnight locations, driving distances and times.

## Social + Reviews + Photo Gallery
Profile tab now has Settings | Social toggle.

Social view includes 5 sub-views:
- **Photos**: 9 trip photos in 3-column grid (gradient tiles with icons), expandable with captions, location, likes, hashtags, route/campground tags
- **Stories**: 3 trip stories (expandable to full body), Traveler of the Month card (Sarah & Mike, 2,340 mi, 8 parks), likes/comments
- **Tips**: 8 community tips from fellow RVers, categorized (Driving, Camping, Wildlife, Weather, Food, Gear), upvote counts
- **Reviews**: 6 reviews for campgrounds and routes, star ratings (1-5), review titles and bodies, helpful counts, RV type tags
- **Badges**: 12 achievement badges across 4 tiers (Bronze, Silver, Gold, Aurora), 8 earned with checkmarks, 4 in-progress with progress bars

Traveler Stats grid: Miles Driven (1,247), Parks Visited (5), Campgrounds (8), Routes Done (3), Wildlife Spotted (15), Sunsets (9)

## Build Status
- Prompt 1/9: Foundation + Onboarding + Auth + Design System (COMPLETE)
- Prompt 2/9: Dashboard + Booking Integration (COMPLETE)
- Prompt 3/9: Route Engine + Interactive Map (COMPLETE)
- Prompt 4/9: Parks & Campgrounds Database (COMPLETE)
- Prompt 5/9: Events & Activities Calendar (COMPLETE)
- Prompt 6/9: Weather + Northern Lights Tracker (COMPLETE)
- Prompt 7/9: Trip Planner + Itinerary Builder (COMPLETE)
- Prompt 8/9: Social + Reviews + Photo Gallery (COMPLETE)
- Prompt 9/9: Polish + Animations + PWA + Performance (COMPLETE)

## Post-Build Enhancements (COMPLETE)
- **Guest Mode**: Browse all content without creating an account. `continueAsGuest()` in AuthContext stores flag in AsyncStorage. Guest users see all tabs but get a "Create Account" CTA on Profile.
- **Social Auth Buttons**: Google, Apple, Facebook buttons on auth screen (visual/demo — shows alert explaining availability on alaskarvrent.com launch). Ready for real OAuth integration.
- **Back Arrow Fix**: Removed stray back button from auth.tsx. Changed auth screen from `presentation: "modal"` to `presentation: "card"` with `gestureEnabled: false` to prevent swipe-back navigation.
- **Welcoming Onboarding**: Slide 1 now says "The Last Frontier Awaits You" with multi-language welcome rotation (English, German, French, Spanish, Italian, Russian) and trust badges (All paved roads, GPS included, 24/7 support).
- **Guest CTA on Onboarding**: Slide 5 now has "Just Browsing? Explore as Guest" button alongside the main CTA and "Already have an account? Sign In" link.
- **Auth Screen Redesign**: Social login buttons at top, "or use email" divider, email form below, "Explore as Guest" button at bottom.
- **Profile Guest Mode**: Guest users see compass icon avatar, "Guest Explorer" name, and a prominent "Create Account to Save Progress" gradient CTA button.

## Prompt 9 Polish Details
- **AnimatedPressable**: Reusable spring-based press animation component with haptic feedback (components/AnimatedPressable.tsx)
- **StarField drift**: Stars now gently float with parallax translateY animation
- **Confetti burst**: Aurora-colored confetti particles on onboarding slide 5
- **Haptic consistency**: Light haptics on all toggle buttons, filter chips, month pickers, category selectors across all tabs
- **Press scale feedback**: All interactive elements have press scale (0.88–0.97) with spring animations
- **App icon**: Custom AI-generated Alaska aurora + mountains + RV icon set (icon, splash, favicon, Android adaptive icons)
- **PWA manifest**: manifest.json with theme color, icons, and standalone display mode
- **Apple meta tags**: apple-mobile-web-app-capable, status-bar-style, apple-touch-icon on landing page
- **Version**: v1.0.0 — Alaska RV Rent 2026
