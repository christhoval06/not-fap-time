#!/usr/bin/env bash
# Regenerates every app icon + splash logo PNG from assets/brand/icon.html.
# Requires: Google Chrome (headless render) and ImageMagick (`magick`).
# Usage: ./scripts/generate-brand-assets.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/assets/brand/icon.html"
OUT="$ROOT/assets/brand/generated"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
IOS_ASSETS="$ROOT/ios/NotFapTime/Images.xcassets"
ANDROID_RES="$ROOT/android/app/src/main/res"

mkdir -p "$OUT"

# 1. Render 1024px masters.
for mode in icon mark mono; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --default-background-color=00000000 --window-size=1024,1024 \
    --screenshot="$OUT/$mode.png" "file://$SRC?mode=$mode" >/dev/null 2>&1
done

# 2. iOS app icon (must be opaque — no alpha channel).
ICONSET="$IOS_ASSETS/AppIcon.appiconset"
for spec in "Icon-40:40" "Icon-60:60" "Icon-58:58" "Icon-87:87" "Icon-80:80" \
            "Icon-120:120" "Icon-180:180" "Icon-1024:1024"; do
  name="${spec%%:*}"; size="${spec##*:}"
  magick "$OUT/icon.png" -resize "${size}x${size}" -background "#0B0E14" -alpha remove -alpha off \
    "$ICONSET/$name.png"
done

# The React Native header uses the same artwork as the launcher.
cp "$ICONSET/Icon-120.png" "$ROOT/assets/brand/app-icon.png"

# 3. iOS splash logo (180pt).
SPLASH_SET="$IOS_ASSETS/SplashLogo.imageset"
mkdir -p "$SPLASH_SET"
magick "$OUT/mark.png" -resize 180x180 "$SPLASH_SET/SplashLogo.png"
magick "$OUT/mark.png" -resize 360x360 "$SPLASH_SET/SplashLogo@2x.png"
magick "$OUT/mark.png" -resize 540x540 "$SPLASH_SET/SplashLogo@3x.png"

# 4. Android launcher icons.
#    Adaptive foreground/monochrome = 108dp canvas; the mark is shrunk to 86%
#    so the ring stays inside the 66dp safe zone (also used by the Android 12 splash).
for spec in "mdpi:1" "hdpi:1.5" "xhdpi:2" "xxhdpi:3" "xxxhdpi:4"; do
  density="${spec%%:*}"; scale="${spec##*:}"
  dir="$ANDROID_RES/mipmap-$density"
  mkdir -p "$dir"
  legacy=$(printf '%.0f' "$(echo "48 * $scale" | bc)")
  layer=$(printf '%.0f' "$(echo "108 * $scale" | bc)")
  inner=$(printf '%.0f' "$(echo "$layer * 0.86" | bc)")
  radius=$(printf '%.0f' "$(echo "$legacy * 0.22" | bc)")
  half=$(echo "$legacy / 2" | bc)

  # Legacy (pre-Android 8) square icon with rounded corners.
  magick "$OUT/icon.png" -resize "${legacy}x${legacy}" \
    \( -size "${legacy}x${legacy}" xc:none -fill white \
       -draw "roundrectangle 0,0 $((legacy - 1)),$((legacy - 1)) $radius,$radius" \) \
    -compose DstIn -composite "$dir/ic_launcher.png"
  # Legacy round icon.
  magick "$OUT/icon.png" -resize "${legacy}x${legacy}" \
    \( -size "${legacy}x${legacy}" xc:none -fill white \
       -draw "circle $half,$half $half,0" \) \
    -compose DstIn -composite "$dir/ic_launcher_round.png"
  # Adaptive layers.
  for variant in "mark:ic_launcher_foreground" "mono:ic_launcher_monochrome"; do
    magick -size "${layer}x${layer}" xc:none \
      \( "$OUT/${variant%%:*}.png" -resize "${inner}x${inner}" \) \
      -gravity center -compose over -composite -depth 8 "$dir/${variant##*:}.png"
  done
done

echo "Brand assets regenerated in ios/ and android/ (masters in assets/brand/generated)."
