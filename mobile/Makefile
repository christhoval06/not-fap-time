# Android release builds for Not Fap Time.
#
# Signing credentials are read by Gradle from ~/.gradle/gradle.properties
# (NOFAP_UPLOAD_STORE_FILE, NOFAP_UPLOAD_STORE_PASSWORD,
#  NOFAP_UPLOAD_KEY_ALIAS, NOFAP_UPLOAD_KEY_PASSWORD). Never commit them.
#
# Usage:
#   make apk          # signed release APK  -> dist/
#   make apk-arm64    # signed ARM64 release APK -> dist/
#   make aab          # signed release AAB (Play Store) -> dist/
#   make release      # both
#   make install-apk  # build + install release APK on a connected device

ANDROID_DIR   := android
GRADLEW       := ./gradlew
GRADLE_FLAGS  ?= --no-daemon
DIST_DIR      := dist
GRADLE_PROPS  := $(HOME)/.gradle/gradle.properties

APK_OUT := $(ANDROID_DIR)/app/build/outputs/apk/release/app-release.apk
AAB_OUT := $(ANDROID_DIR)/app/build/outputs/bundle/release/app-release.aab

VERSION_NAME := $(shell sed -n 's/^[[:space:]]*versionName "\(.*\)"/\1/p' $(ANDROID_DIR)/app/build.gradle)
VERSION_CODE := $(shell sed -n 's/^[[:space:]]*versionCode \([0-9]*\)/\1/p' $(ANDROID_DIR)/app/build.gradle)
ARTIFACT     := notfap-$(VERSION_NAME)-$(VERSION_CODE)

.DEFAULT_GOAL := help
.PHONY: help apk apk-arm64 aab release install-apk clean check-signing verify deps

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

deps: ## Install JS dependencies if node_modules is missing
	@test -d node_modules || npm ci

check-signing: ## Ensure release signing properties are configured
	@for key in NOFAP_UPLOAD_STORE_FILE NOFAP_UPLOAD_STORE_PASSWORD NOFAP_UPLOAD_KEY_ALIAS NOFAP_UPLOAD_KEY_PASSWORD; do \
		grep -q "^$$key=" $(GRADLE_PROPS) 2>/dev/null || { \
			echo "Missing $$key in $(GRADLE_PROPS)"; exit 1; }; \
	done
	@echo "Release signing configured."

verify: ## Typecheck, lint and test before building
	npm run typecheck
	npm run lint
	npm test -- --silent

apk: deps check-signing ## Build signed release APK into dist/
	cd $(ANDROID_DIR) && $(GRADLEW) $(GRADLE_FLAGS) assembleRelease
	@mkdir -p $(DIST_DIR)
	cp $(APK_OUT) $(DIST_DIR)/$(ARTIFACT).apk
	@echo "APK: $(DIST_DIR)/$(ARTIFACT).apk"

apk-arm64: deps check-signing ## Build signed release APK for ARM64 devices into dist/
	cd $(ANDROID_DIR) && $(GRADLEW) $(GRADLE_FLAGS) assembleRelease -PreactNativeArchitectures=arm64-v8a
	@mkdir -p $(DIST_DIR)
	cp $(APK_OUT) $(DIST_DIR)/$(ARTIFACT)-arm64-v8a.apk
	@echo "APK: $(DIST_DIR)/$(ARTIFACT)-arm64-v8a.apk"

aab: deps check-signing ## Build signed release AAB (Play Store) into dist/
	cd $(ANDROID_DIR) && $(GRADLEW) $(GRADLE_FLAGS) bundleRelease
	@mkdir -p $(DIST_DIR)
	cp $(AAB_OUT) $(DIST_DIR)/$(ARTIFACT).aab
	@echo "AAB: $(DIST_DIR)/$(ARTIFACT).aab"

release: apk aab ## Build both APK and AAB

install-apk: apk ## Build and install release APK on a connected device
	adb install -r $(DIST_DIR)/$(ARTIFACT).apk

clean: ## Remove Gradle build outputs and dist/
	cd $(ANDROID_DIR) && $(GRADLEW) $(GRADLE_FLAGS) clean
	rm -rf $(DIST_DIR)
