import Reminder from '../models/Reminder.js';
import Patient from '../models/Patient.js';
import { deliver } from './notificationService.js';

const TZ = () => process.env.APP_TIMEZONE || 'Asia/Kolkata';
const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// Current wall-clock parts in the configured timezone.
export const localParts = (date = new Date()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ(), year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'long'
    }).formatToParts(date).map((p) => [p.type, p.value])
  );
  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    weekday: parts.weekday.toLowerCase()
  };
};

export const toLocalDateStr = (date) => (date ? localParts(new Date(date)).dateStr : null);

const hhmmToMinutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export const completedOn = (reminder, dateStr) =>
  reminder.repeat === 'once' ? reminder.isCompleted : toLocalDateStr(reminder.lastCompletedAt) === dateStr;

// Does this reminder occur on the given local day?
export const occursOn = (reminder, { dateStr, weekday }) => {
  if (!reminder.isActive) return false;
  const start = toLocalDateStr(reminder.startDate);
  const end = toLocalDateStr(reminder.endDate);
  if (start && dateStr < start) return false;
  if (end && dateStr > end) return false;
  if (reminder.repeat === 'once') return start === dateStr;
  if (reminder.repeat === 'weekly') {
    const days = reminder.days?.length ? reminder.days : [DAY_NAMES[new Date(reminder.startDate).getUTCDay()]];
    return days.includes(weekday);
  }
  // daily: optional day filter
  return !reminder.days?.length || reminder.days.includes(weekday);
};

// Due = occurs today, its time has passed (within the last `windowMin` minutes) and it is not completed yet.
export const isDueNow = (reminder, now = new Date(), windowMin = 60) => {
  const lp = localParts(now);
  if (!occursOn(reminder, lp) || completedOn(reminder, lp.dateStr)) return false;
  const diff = lp.minutes - hhmmToMinutes(reminder.reminderTime);
  return diff >= 0 && diff < windowMin;
};

export const runSchedulerTick = async (now = new Date()) => {
  const lp = localParts(now);
  const candidates = await Reminder.find({ isActive: true, isCompleted: false, lastTriggeredOn: { $ne: lp.dateStr } });
  let triggered = 0;
  for (const r of candidates) {
    if (!isDueNow(r, now)) continue;
    const patient = await Patient.findById(r.patient).select('user isActive');
    if (!patient || patient.isActive === false) continue;
    // Claim the occurrence first so two ticks / processes never send it twice.
    const claimed = await Reminder.updateOne({ _id: r._id, lastTriggeredOn: { $ne: lp.dateStr } }, { $set: { lastTriggeredOn: lp.dateStr } });
    if (!claimed.modifiedCount) continue;
    await deliver({ recipientUserId: patient.user, type: 'reminder', title: r.title, body: r.description });
    triggered++;
  }
  return triggered;
};

let timer = null;
export const startReminderScheduler = () => {
  if (timer || process.env.ENABLE_REMINDER_SCHEDULER === 'false') return;
  timer = setInterval(() => {
    runSchedulerTick().catch((e) => console.error('Reminder scheduler error:', e.message));
  }, 60 * 1000);
  timer.unref();
  console.log('Reminder scheduler started (checks every minute; notifications are logged only until a provider is configured).');
};
export const stopReminderScheduler = () => { if (timer) clearInterval(timer); timer = null; };
