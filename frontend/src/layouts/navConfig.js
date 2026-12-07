import { AlertTriangle, Bell, BarChart3, Compass, Gamepad2, Home, Image, MessageCircle, Settings, Users } from 'lucide-react'

// `primary` items also appear in the mobile bottom bar.
export const patientNav = [
  { to: '/patient', end: true, icon: Home, label: 'nav.home', primary: true },
  { to: '/patient/memories', icon: Image, label: 'nav.memoryWorld', primary: true },
  { to: '/patient/games', icon: Gamepad2, label: 'nav.games', primary: true },
  { to: '/patient/talk', icon: MessageCircle, label: 'nav.talk', primary: true },
  { to: '/patient/journey', icon: Compass, label: 'nav.journey' },
  { to: '/patient/routine', icon: Bell, label: 'nav.routine' },
  { to: '/patient/emergency', icon: AlertTriangle, label: 'nav.emergency' },
  { to: '/patient/settings', icon: Settings, label: 'nav.settings' },
]

export const caregiverNav = [
  { to: '/caregiver', end: true, icon: Home, label: 'nav.dashboard', primary: true },
  { to: '/caregiver/patients', icon: Users, label: 'nav.patients', primary: true },
  { to: '/caregiver/memories', icon: Image, label: 'nav.memories', primary: true },
  { to: '/caregiver/reminders', icon: Bell, label: 'nav.reminders' },
  { to: '/caregiver/journey', icon: Compass, label: 'nav.journeyManage' },
  { to: '/caregiver/reports', icon: BarChart3, label: 'nav.reports' },
  { to: '/caregiver/alerts', icon: AlertTriangle, label: 'nav.alerts', primary: true, alertBadge: true },
  { to: '/caregiver/settings', icon: Settings, label: 'nav.settings' },
]
