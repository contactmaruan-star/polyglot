import { dayKey } from './logic.js';

export const ENVS = [
  { id: 'production', name: 'Production', blurb: 'Edit, motion, grade. Projects and assets.' },
  { id: 'business', name: 'Business', blurb: 'Clients, finances, proposals, agency ops.' },
  { id: 'lab', name: 'Creative Lab', blurb: 'Research, references, scripts, experiments.' },
];
export const envName = id => ENVS.find(e => e.id === id)?.name || '';

export const DEFAULT_RESET_STEPS = [
  { id: 'r1', text: 'Drink a glass of water', minutes: 1 },
  { id: 'r2', text: 'Wash face and hands', minutes: 1 },
  { id: 'r3', text: 'Clean and organize the desk', minutes: 2 },
  { id: 'r4', text: 'Stretch or walk around', minutes: 1 },
  { id: 'r5', text: 'Take a few deep breaths', minutes: 1 },
  { id: 'r6', text: 'Choose one important task', minutes: 1, kind: 'task' },
  { id: 'r7', text: 'Start a 25-minute focus session', minutes: 0, kind: 'focus' },
];
export const MINI_RESET = [
  { id: 'm1', text: 'Drink a glass of water', minutes: 1 },
  { id: 'm2', text: 'Three slow breaths', minutes: 1 },
  { id: 'm3', text: 'Choose one important task', minutes: 0, kind: 'task' },
];

export const DEFAULT_HABITS = [
  { id: 'h-wake', name: 'Wake up on time' },
  { id: 'h-reset', name: 'Morning reset', auto: 'reset' },
  { id: 'h-water', name: 'Hydration', auto: 'water' },
  { id: 'h-focus', name: 'Focused work', auto: 'focus' },
  { id: 'h-move', name: 'Exercise or movement' },
  { id: 'h-create', name: 'Creative practice', auto: 'creative' },
  { id: 'h-room', name: 'Room and desk organization' },
  { id: 'h-reflect', name: 'Evening reflection', auto: 'reflection' },
];
export const AUTO_HINT = { reset: 'completes with a finished reset', water: 'completes at your water goal', focus: 'completes at 25 min of focus',
  creative: 'completes when you log creative output', reflection: 'completes when you write a reflection' };

export const DEFAULT_SHORTCUTS = [
  { id: 's1', env: 'production', name: 'Premiere Pro', type: 'app', target: 'Adobe Premiere Pro' },
  { id: 's2', env: 'production', name: 'After Effects', type: 'app', target: 'Adobe After Effects' },
  { id: 's3', env: 'production', name: 'DaVinci Resolve', type: 'app', target: 'DaVinci Resolve' },
];

// Maintenance checklist. `every` = days between reminders.
export const MAINT_ITEMS = [
  { id: 'dl', group: 'software', text: 'Clear out Downloads', every: 14 },
  { id: 'desk', group: 'software', text: 'Tidy the Desktop', every: 7 },
  { id: 'login', group: 'software', text: 'Review startup (login) items', every: 60 },
  { id: 'apps', group: 'software', text: 'Review unused applications', every: 90 },
  { id: 'upd', group: 'software', text: 'Check for macOS updates', every: 30 },
  { id: 'ext', group: 'software', text: 'Review browser extensions', every: 60 },
  { id: 'screen', group: 'physical', text: 'Clean the screen (microfibre cloth, powered off)', every: 14 },
  { id: 'kb', group: 'physical', text: 'Clean the keyboard', every: 30 },
  { id: 'ext2', group: 'physical', text: 'Wipe the exterior and trackpad', every: 14 },
  { id: 'vent', group: 'physical', text: 'Check vents and the desk surface under the laptop for dust', every: 60 },
];

export const CHALLENGES = [
  'Cut a 10-second cinematic edit using only footage you already own.',
  'Recreate a transition you admire, frame by frame, without a preset.',
  'Sound-design a 15-second clip using only sounds you record yourself.',
  'Write a 30-second ad concept for a product on your desk. Boards only, no polish.',
  'Shoot one interesting frame within 10 minutes of leaving your door.',
  "Re-cut yesterday's edit 20% shorter. Keep only what earns its seconds.",
  'Make a match cut between two unrelated objects.',
  'Colour-grade one shot three completely different ways. Pick the winner and say why.',
  'Design a title sequence for a film that does not exist.',
  'Edit a 12-second montage to a single drum loop. Cut on every hit.',
  'Take an ad you saw this week and rewrite its first 3 seconds.',
  'Make something with a single locked-off shot and no cuts. Let motion inside the frame carry it.',
  'Build a kinetic-type animation for one sentence you heard today.',
  'Recreate a famous movie shot with whatever light you have available.',
  'Pitch a brand a campaign idea in three sentences. Write them down.',
  'Make a J-cut and an L-cut version of the same dialogue. Compare how they feel.',
  'Find a boring clip and make it interesting using only speed, crop and sound.',
  'Storyboard a 20-second reel in six frames.',
  'Cut a 10-second edit with zero music. Let sound design carry the rhythm.',
  'Reverse-engineer one lighting setup from a still. Note what you would copy.',
  'Create an animated logo sting in under 45 minutes. Stop when the timer ends.',
  'Shoot a "day in the life" of an object in five shots.',
  'Remove every transition from a recent edit. Where does it break? Where does it improve?',
  'Write the opening line of a script, then ten alternative versions. Choose one.',
  'Try a new shortcut set or workflow in your editor for one whole session.',
  'Rebuild the pacing of a trailer you like in a 15-second version.',
  'Photograph reflections for ten minutes. Pick the best three.',
  'Make a before/after of a drab shot, using only colour and contrast.',
  'Mix a layered ambience (room tone, texture, a single accent) for an empty scene.',
  'Design a one-page offer for a service you could sell to a client next week.',
  'Take a client brief you have done before and propose a radically different angle.',
  'Edit 10 seconds where the cuts only happen on movement.',
  'Create a thumbnail and a hook line for a video you want to make.',
  'Recut a scene from a film in a different genre by changing only music and pacing.',
  'Study one ad frame by frame. Write down five decisions the director made.',
  'Animate a single shape expressing an emotion. Ten seconds, no text.',
  'Make a looping clip that feels seamless.',
  'Record voiceover for one paragraph. Do it three times with different intent.',
  'Make a mood board of 12 references for a project you want to start.',
  'Finish one half-done project from your folders: only the next 20 minutes of work.',
];

export const defaultState = (today = dayKey()) => ({
  v: 1,
  profile: { name: '' },
  settings: { theme: 'light', sound: true, notify: true, waterGoal: 8, pomodoro: 25, deep: 50, breakMin: 5, longBreakMin: 15,
    resetSteps: DEFAULT_RESET_STEPS.map(s => ({ ...s })) },
  tasks: [],            // {id,title,env,day,done,doneDay,created}
  days: {},             // day -> {mission:{text,done}, water, reflection:{did,distracted,learned,improve,tomorrow}}
  habits: DEFAULT_HABITS.map(h => ({ ...h, created: today })),
  habitLog: {},         // day -> [habitId] (manual completions)
  sessions: [],         // {id,day,start,end,plannedMin,actualSec,taskId,taskTitle,kind,completed}
  active: null,         // running/paused focus session (persisted so a relaunch resumes it)
  resets: [],           // {id,day,ts,mode,stepsDone,stepsTotal,completed,sec}
  challenges: {},       // day -> {text, done, custom}
  vault: [],            // {id,title,kind,url,note,tags[],created}
  ideas: [],            // {id,title,desc,refs,status,created,doneDay}
  outputs: [],          // {id,day,text,kind,ref}
  maint: {},            // itemId -> last done timestamp
  shortcuts: DEFAULT_SHORTCUTS.map(s => ({ ...s })),
  created: today,
});

/** Fill in anything a stored file lacks so old data keeps working as the app grows. */
export function migrate(raw) {
  const base = defaultState();
  const s = { ...base, ...raw, settings: { ...base.settings, ...(raw.settings || {}) }, profile: { ...base.profile, ...(raw.profile || {}) } };
  for (const k of ['tasks', 'habits', 'sessions', 'resets', 'vault', 'ideas', 'outputs', 'shortcuts']) if (!Array.isArray(s[k])) s[k] = base[k];
  for (const k of ['days', 'habitLog', 'challenges', 'maint']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  return s;
}
