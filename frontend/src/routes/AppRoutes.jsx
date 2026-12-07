import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute, { GuestRoute } from './ProtectedRoute'
import PublicLayout from '../layouts/PublicLayout'
import { CaregiverLayout, PatientLayout } from '../layouts/AppLayout'
import { Spinner } from '../components/ui'

const Home = lazy(() => import('../pages/public/Home'))
const About = lazy(() => import('../pages/public/About'))
const Features = lazy(() => import('../pages/public/Features'))
const Contact = lazy(() => import('../pages/public/Contact'))
const Login = lazy(() => import('../pages/public/Login'))
const Register = lazy(() => import('../pages/public/Register'))
const ForgotPassword = lazy(() => import('../pages/public/ForgotPassword'))
const ResetPassword = lazy(() => import('../pages/public/ResetPassword'))
const NotFound = lazy(() => import('../pages/public/NotFound'))

const PatientDashboard = lazy(() => import('../pages/patient/PatientDashboard'))
const MemoryWorld = lazy(() => import('../pages/patient/MemoryWorld'))
const MemoryGames = lazy(() => import('../pages/patient/MemoryGames'))
const TalkWithAI = lazy(() => import('../pages/patient/TalkWithAI'))
const LifeJourney = lazy(() => import('../pages/patient/LifeJourney'))
const DailyRoutine = lazy(() => import('../pages/patient/DailyRoutine'))
const EmergencyHelp = lazy(() => import('../pages/patient/EmergencyHelp'))
const PatientSettings = lazy(() => import('../pages/patient/PatientSettings'))

const CaregiverDashboard = lazy(() => import('../pages/caregiver/CaregiverDashboard'))
const PatientProfile = lazy(() => import('../pages/caregiver/PatientProfile'))
const MemoryManager = lazy(() => import('../pages/caregiver/MemoryManager'))
const ReminderManager = lazy(() => import('../pages/caregiver/ReminderManager'))
const TimelineManager = lazy(() => import('../pages/caregiver/TimelineManager'))
const ActivityReports = lazy(() => import('../pages/caregiver/ActivityReports'))
const EmergencyAlerts = lazy(() => import('../pages/caregiver/EmergencyAlerts'))
const CaregiverSettings = lazy(() => import('../pages/caregiver/CaregiverSettings'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/features" element={<Features />} />
          <Route path="/contact" element={<Contact />} />
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<ProtectedRoute roles={['patient']} />}>
          <Route path="/patient" element={<PatientLayout />}>
            <Route index element={<PatientDashboard />} />
            <Route path="memories" element={<MemoryWorld />} />
            <Route path="games" element={<MemoryGames />} />
            <Route path="talk" element={<TalkWithAI />} />
            <Route path="journey" element={<LifeJourney />} />
            <Route path="routine" element={<DailyRoutine />} />
            <Route path="emergency" element={<EmergencyHelp />} />
            <Route path="settings" element={<PatientSettings />} />
            <Route path="*" element={<Navigate to="/patient" replace />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['caregiver']} />}>
          <Route path="/caregiver" element={<CaregiverLayout />}>
            <Route index element={<CaregiverDashboard />} />
            <Route path="patients" element={<PatientProfile />} />
            <Route path="memories" element={<MemoryManager />} />
            <Route path="reminders" element={<ReminderManager />} />
            <Route path="journey" element={<TimelineManager />} />
            <Route path="reports" element={<ActivityReports />} />
            <Route path="alerts" element={<EmergencyAlerts />} />
            <Route path="settings" element={<CaregiverSettings />} />
            <Route path="*" element={<Navigate to="/caregiver" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
