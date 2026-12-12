
import {
    useEffect,
    useState,
    type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        let isMounted = true

        async function loadSession() {
            try {
                const { data, error } = await supabase.auth.getSession()

                if (error) throw error

                if (isMounted) {
                    setSession(data.session)
                    setIsLoading(false)
                }
            } catch (error) {
                console.error('Unable to load session:', error)

                if (isMounted) {
                    setSession(null)
                    setIsLoading(false)
                }
            }
        }

        void loadSession()

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, newSession) => {
            if (isMounted) {
                setSession(newSession)
                setIsLoading(false)
            }
        })

        return () => {
            isMounted = false
            subscription.unsubscribe()
        }
    }, [])

    async function signOut() {
        const { error } = await supabase.auth.signOut()

        if (error) throw error
    }

    return (
        <AuthContext.Provider
            value={{
                user: session?.user ?? null,
                session,
                isLoading,
                signOut,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}
