'use client'

import React, { useState } from 'react'
import { loginUser, registerUser } from '@/app/actions'
import { useRouter } from 'next/navigation'
import { Shield, Key, Mail, Loader2 } from 'lucide-react'

// Premium Button component for high-fidelity Zinc design
const PremiumButton = ({ children, loading, ...props }: any) => (
  <button
    {...props}
    disabled={loading}
    className="w-full bg-zinc-100 hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-medium py-3 rounded-lg transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
  >
    {loading ? <Loader2 className="animate-spin" size={18} /> : children}
  </button>
)

const PremiumInput = ({ icon: Icon, ...props }: any) => (
  <div className="relative group">
    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-zinc-200 transition-colors">
      <Icon size={18} />
    </div>
    <input
      {...props}
      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2.5 pl-10 pr-4 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-700 focus:border-zinc-700 transition-all"
    />
  </div>
)

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('email', email)
      formData.append('password', password)
      
      await loginUser(formData)
      router.push('/')
      router.refresh()
    } catch (err: any) {
      if (err.message === 'NEXT_REDIRECT') throw err
      console.error('[Login Error]', err.message)
      setError(err.message)
      setLoading(false)
    }
  }

  const handleSignUp = async () => {
    if (!email || !password) {
      setError('Please provide email and password')
      return
    }

    setLoading(true)
    setError(null)
    
    try {
      const formData = new FormData()
      formData.append('email', email)
      formData.append('password', password)
      formData.append('name', email.split('@')[0])

      await registerUser(formData)
      router.push('/')
      router.refresh()
    } catch (err: any) {
      if (err.message === 'NEXT_REDIRECT') throw err
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 selection:bg-zinc-800 selection:text-zinc-100">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center space-y-2">
          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl">
            <Shield className="text-zinc-100" size={32} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Jira-Lite Cloud</h1>
          <p className="text-zinc-500 text-sm">Software Development Workspace</p>
        </div>

        <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-8 backdrop-blur-xl shadow-2xl space-y-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider ml-1">Email Address</label>
              <PremiumInput
                icon={Mail}
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e: any) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider ml-1">Password</label>
              <PremiumInput
                icon={Key}
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e: any) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div className="p-3 bg-zinc-900/50 border border-red-900/50 rounded-lg text-red-400 text-xs text-center">
                {error}
              </div>
            )}

            <PremiumButton
              type="submit"
              loading={loading}
            >
              Sign In
            </PremiumButton>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-zinc-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-zinc-950 px-2 text-zinc-600">No account?</span>
            </div>
          </div>

          <button
            onClick={handleSignUp}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 text-sm text-zinc-400 hover:text-zinc-100 transition-colors py-2"
          >
            Create Account
          </button>
        </div>

        <p className="text-center text-xs text-zinc-600">
          Jira-Lite Agile Cloud. All systems operational.
        </p>
      </div>
    </div>
  )
}
