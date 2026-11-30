#!/usr/bin/env bash
set -euo pipefail

echo "🚀 Scaffolding Not Fap Time directory structure..."

# Helper: create directory and add .gitkeep if empty
make_dir() {
  local dir="$1"
  mkdir -p "$dir"
  if [ -z "$(ls -A "$dir" 2>/dev/null)" ]; then
    touch "$dir/.gitkeep"
  fi
}

# ------------------------------------------------------------------------------
# 1. Mobile (React Native + Native Swift/Kotlin)
# ------------------------------------------------------------------------------
MOBILE_SRC="mobile/src"

# Configs & Core
make_dir "$MOBILE_SRC/configs"
make_dir "$MOBILE_SRC/core/theme"
make_dir "$MOBILE_SRC/core/l10n/locales"
make_dir "$MOBILE_SRC/core/errors"
make_dir "$MOBILE_SRC/core/di"
make_dir "$MOBILE_SRC/core/crypto"
make_dir "$MOBILE_SRC/core/utils"
make_dir "$MOBILE_SRC/core/ui"
make_dir "$MOBILE_SRC/core/navigation"

# Native placeholder dirs (Swift / Kotlin)
# Note: If initializing with React Native CLI later, merge into generated ios/ and android/ dirs
make_dir "mobile/ios/NativeModules"
make_dir "mobile/android/app/src/main/java/nativemodules"

# Feature-sliced Clean Architecture modules
FEATURES=(
  "auth"
  "streak"
  "calendar"
  "leaderboard"
  "groups"
  "chat"
  "sos"
)

for feature in "${FEATURES[@]}"; do
  BASE="$MOBILE_SRC/features/$feature"

  # Domain layer (pure TS, zero Firebase/React imports)
  make_dir "$BASE/domain/entities"
  make_dir "$BASE/domain/repository"
  make_dir "$BASE/domain/usecases"

  # Data layer (DTO models, datasources, Firebase/local repository implementations)
  make_dir "$BASE/data/models"
  make_dir "$BASE/data/datasources"
  make_dir "$BASE/data/repository"

  # Presentation layer (screens, components, hooks/viewmodels)
  make_dir "$BASE/presentation/screens"
  make_dir "$BASE/presentation/components"
  make_dir "$BASE/presentation/hooks"
done

# Mobile tests mirror
make_dir "mobile/__tests__/unit"
make_dir "mobile/__tests__/integration"

# ------------------------------------------------------------------------------
# 2. Server (Firebase Cloud Functions, Rules, Scripts)
# ------------------------------------------------------------------------------
make_dir "server/functions/src/triggers"
make_dir "server/functions/src/callable"
make_dir "server/functions/src/scheduled"
make_dir "server/functions/src/services"
make_dir "server/functions/src/utils"
make_dir "server/functions/__tests__"
make_dir "server/rules"
make_dir "server/scripts"

# ------------------------------------------------------------------------------
# 3. Landing Pages (Marketing, Onboarding, Privacy, Legal)
# ------------------------------------------------------------------------------
make_dir "landing-pages/public"
make_dir "landing-pages/src/components"
make_dir "landing-pages/src/pages"
make_dir "landing-pages/src/styles"
make_dir "landing-pages/src/assets"
make_dir "landing-pages/src/l10n"

echo "✅ Done! Directory tree created:"
echo "   - mobile/src/{configs,core,features/{auth,streak,calendar,leaderboard,groups,chat,sos}}"
echo "   - mobile/{ios,android}"
echo "   - server/{functions,rules,scripts}"
echo "   - landing-pages/{public,src}"
