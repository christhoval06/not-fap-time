/**
 * Firebase composition root.
 *
 * The native SDKs are initialised from GoogleService-Info.plist (iOS) and
 * google-services.json (Android). This module only exposes the configured
 * instances so that `data/` implementations can receive them through DI.
 *
 * Do NOT import this file from `domain/` or `presentation/`.
 */
import { Platform } from 'react-native';
import { getApp } from '@react-native-firebase/app';
import { connectAuthEmulator, getAuth } from '@react-native-firebase/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
} from '@react-native-firebase/firestore';
import {
  connectStorageEmulator,
  getStorage,
} from '@react-native-firebase/storage';

/** Flip to true to point a dev build at `firebase emulators:start`. */
const USE_EMULATORS = false;

// The Android emulator reaches the host machine through 10.0.2.2.
const EMULATOR_HOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const AUTH_EMULATOR_PORT = 9099;
const FIRESTORE_EMULATOR_PORT = 8080;
const STORAGE_EMULATOR_PORT = 9199;

export interface FirebaseServices {
  auth: ReturnType<typeof getAuth>;
  firestore: ReturnType<typeof getFirestore>;
  storage: ReturnType<typeof getStorage>;
}

let services: FirebaseServices | null = null;

export function getFirebaseServices(): FirebaseServices {
  if (services) {
    return services;
  }

  const app = getApp();
  const auth = getAuth(app);
  const firestore = getFirestore(app);
  const storage = getStorage(app);

  if (__DEV__ && USE_EMULATORS) {
    connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${AUTH_EMULATOR_PORT}`);
    connectFirestoreEmulator(firestore, EMULATOR_HOST, FIRESTORE_EMULATOR_PORT);
    connectStorageEmulator(storage, EMULATOR_HOST, STORAGE_EMULATOR_PORT);
  }

  services = { auth, firestore, storage };
  return services;
}
