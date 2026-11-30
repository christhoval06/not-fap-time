#!/usr/bin/env node
// Creates or updates challenges/{id} docs. Clients cannot write the catalog, so
// this runs with the Admin SDK.
//
// Emulator:   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/seed-challenges.mjs --project demo-notfap
// Production: gcloud auth application-default login
//             node scripts/seed-challenges.mjs --project <project-id>
//
// Days are epoch days (local calendar days since 1970-01-01). By default the
// starter set opens today; pass --start-day <n> to pick another day.
import { createRequire } from 'node:module';

const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const arg = (name) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
};

const projectId = arg('project');
if (!projectId) {
  console.error('Usage: node scripts/seed-challenges.mjs --project <id> [--start-day <n>]');
  process.exit(1);
}
const startDay = Number(arg('start-day') ?? Math.floor(Date.now() / 86_400_000));

// Must match parseChallenge() in functions/src/services/challenges.ts:
// type 'checkins' | 'cleanRun' | 'daily', 1 <= target <= 365, 0 <= points <= 1000.
// Daily habits also need 1 <= pointsPerDay <= 20 and a category:
// 'social' | 'screenTime' | 'reading' | 'exercise' | 'focus' | 'other'.
// They are self-reported, so all habits together pay at most 40 points a day
// (DAILY_HABIT_POINTS_CAP); `points` is a one-time bonus at `target` days.
const habit = (category, title, description, pointsPerDay, target, bonus) => ({
  title,
  description,
  type: 'daily',
  category,
  pointsPerDay,
  target,
  points: bonus,
  startDay,
  endDay: startDay + 29,
  active: true,
});
const CHALLENGES = {
  'first-week': {
    title: { en: 'First Week', es: 'Primera semana' },
    description: {
      en: 'Check in 7 days in a row. A relapse restarts the count.',
      es: 'Registra 7 días seguidos. Una recaída reinicia la cuenta.',
    },
    type: 'cleanRun',
    target: 7,
    points: 70,
    startDay,
    endDay: startDay + 13,
    active: true,
  },
  'steady-month': {
    title: { en: 'Steady Month', es: 'Mes constante' },
    description: {
      en: 'Check in on 20 days within the next 30. Slips do not erase progress.',
      es: 'Registra 20 días dentro de los próximos 30. Los tropiezos no borran tu progreso.',
    },
    type: 'checkins',
    target: 20,
    points: 150,
    startDay,
    endDay: startDay + 29,
    active: true,
  },
  'clean-30': {
    title: { en: '30 Clean Days', es: '30 días limpios' },
    description: {
      en: 'Thirty check-ins in a row within 45 days.',
      es: 'Treinta registros seguidos en 45 días.',
    },
    type: 'cleanRun',
    target: 30,
    points: 400,
    startDay,
    endDay: startDay + 44,
    active: true,
  },
  'no-social-media': habit(
    'social',
    { en: 'No Social Media', es: 'Sin redes sociales' },
    {
      en: 'Stay off social feeds for the day. Mark it done each evening.',
      es: 'Mantente fuera de las redes sociales durante el día. Márcalo cada noche.',
    },
    10, 21, 100,
  ),
  'less-screen-time': habit(
    'screenTime',
    { en: 'Less Screen Time', es: 'Menos tiempo de pantalla' },
    {
      en: 'Keep recreational screen time under 2 hours today.',
      es: 'Mantén el tiempo de pantalla recreativo por debajo de 2 horas hoy.',
    },
    8, 21, 80,
  ),
  'read-a-book': habit(
    'reading',
    { en: 'Read 20 Pages', es: 'Lee 20 páginas' },
    {
      en: 'Focus on a book: read at least 20 pages today.',
      es: 'Enfócate en un libro: lee al menos 20 páginas hoy.',
    },
    8, 20, 80,
  ),
  'move-your-body': habit(
    'exercise',
    { en: 'Move Your Body', es: 'Mueve tu cuerpo' },
    {
      en: 'Exercise for 30 minutes: training, running, walking or sport.',
      es: 'Haz 30 minutos de ejercicio: entrenamiento, correr, caminar o deporte.',
    },
    10, 20, 100,
  ),
  'deep-focus': habit(
    'focus',
    { en: 'Deep Focus Block', es: 'Bloque de enfoque' },
    {
      en: 'One 60-minute block of focused work or study, phone in another room.',
      es: 'Un bloque de 60 minutos de trabajo o estudio, con el teléfono en otra habitación.',
    },
    6, 20, 60,
  ),
};

initializeApp({ projectId });
const db = getFirestore();
const batch = db.batch();
for (const [id, data] of Object.entries(CHALLENGES)) {
  batch.set(db.collection('challenges').doc(id), data);
}
await batch.commit();
console.log(`Seeded ${Object.keys(CHALLENGES).length} challenges into ${projectId} (startDay ${startDay}).`);
