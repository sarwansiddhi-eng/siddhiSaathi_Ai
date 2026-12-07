import { Activity, Bell, Droplets, Pill, Stethoscope, Utensils } from 'lucide-react'

export const MEMORY_CATEGORIES = ['family', 'childhood', 'friends', 'education', 'career', 'travel', 'celebration', 'other']
export const TIMELINE_CATEGORIES = ['childhood', 'education', 'family', 'career', 'marriage', 'travel', 'celebration', 'achievement', 'other']
export const REMINDER_TYPES = ['medicine', 'food', 'water', 'appointment', 'exercise', 'activity', 'custom', 'other']
export const REPEATS = ['once', 'daily', 'weekly']
export const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
export const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say']

export const reminderIcon = { medicine: Pill, food: Utensils, water: Droplets, appointment: Stethoscope, exercise: Activity }
export const iconForReminder = (type) => reminderIcon[type] || Bell

export const shuffle = (arr) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
