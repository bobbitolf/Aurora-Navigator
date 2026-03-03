# Alaska RV Rent Companion App

## Overview
Premium companion app for Alaska RV Rent — an RV rental company in Anchorage, Alaska. Built as an Expo React Native app with the "Alaska Aurora" dark design system.

## Tech Stack
- **Frontend**: Expo (SDK 54), React Native, Expo Router (file-based routing)
- **State**: AsyncStorage for persistence, React Context for auth
- **Fonts**: Outfit (headers), DM Sans (body)
- **Styling**: StyleSheet with Alaska Aurora design system (dark theme, glassmorphism)
- **Backend**: Express on port 5000 (landing page + API shell)
- **Frontend Dev Server**: Expo on port 8081

## Architecture
```
app/
  _layout.tsx          # Root layout: fonts, providers (Auth, Query, Keyboard)
  index.tsx            # Auth router: redirects to onboarding/auth/tabs
  onboarding.tsx       # 5-slide horizontal swipe onboarding
  auth.tsx             # Sign up / Sign in screen
  (tabs)/
    _layout.tsx        # 5-tab navigation (Home, Explore, Planner, Events, Profile)
    index.tsx          # Dashboard home
    explore.tsx        # Alaska highways & campgrounds
    planner.tsx        # Trip planner with templates
    events.tsx         # Seasonal events calendar
    profile.tsx        # User profile & settings

components/
  AuroraBackground.tsx # Animated aurora borealis gradient background
  StarField.tsx        # Parallax twinkling star particles
  GlassCard.tsx        # Glassmorphism card component
  ErrorBoundary.tsx    # Error boundary wrapper
  ErrorFallback.tsx    # Error fallback UI

contexts/
  AuthContext.tsx       # Auth state management (AsyncStorage-backed)

lib/
  types.ts             # TypeScript interfaces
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

## Build Status
- Prompt 1/9: Foundation + Onboarding + Auth + Design System (COMPLETE)
- Prompts 2-9: Future development
