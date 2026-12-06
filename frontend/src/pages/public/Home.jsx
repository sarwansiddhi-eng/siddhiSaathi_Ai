
import { Link } from 'react-router-dom'

function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-blue-50">
      <nav className="flex items-center justify-between px-6 py-5 md:px-16">
        <h1 className="text-2xl font-bold text-teal-700">
          SiddhiSaathi
        </h1>

        <div className="flex gap-3">
          <Link
            to="/login"
            className="rounded-lg px-4 py-2 font-medium text-teal-700"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="rounded-lg bg-teal-700 px-4 py-2 text-white"
          >
            Get Started
          </Link>
        </div>
      </nav>

      <section className="mx-auto flex max-w-6xl flex-col items-center px-6 py-24 text-center">
        <span className="rounded-full bg-teal-100 px-4 py-2 text-sm text-teal-800">
          Your Personal Memory Companion
        </span>

        <h2 className="mt-7 max-w-3xl text-4xl font-bold leading-tight text-slate-800 md:text-6xl">
          Memories make life
          <span className="text-teal-700"> meaningful.</span>
        </h2>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
          A caring digital companion for personal memories,
          engaging activities and everyday assistance.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <Link
            to="/register"
            className="rounded-xl bg-teal-700 px-7 py-3 font-semibold text-white shadow-lg hover:bg-teal-800"
          >
            Get Started
          </Link>

          <Link
            to="/about"
            className="rounded-xl border border-teal-700 px-7 py-3 font-semibold text-teal-700"
          >
            Learn More
          </Link>
        </div>
      </section>
    </main>
  )
}

export default Home
