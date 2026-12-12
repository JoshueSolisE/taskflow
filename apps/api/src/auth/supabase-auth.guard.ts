import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { createClient } from '@supabase/supabase-js';
import type { Request } from 'express';

interface AuthenticatedUser {
    id: string;
    email?: string;
}

type AuthenticatedRequest = Request & {
    user?: AuthenticatedUser;
};

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
    private readonly supabase;

    constructor() {
        const supabaseUrl = process.env.SUPABASE_URL;
        const publishableKey =
            process.env.SUPABASE_PUBLISHABLE_KEY;

        if (!supabaseUrl || !publishableKey) {
            throw new Error(
                'Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY',
            );
        }

        this.supabase = createClient(
            supabaseUrl,
            publishableKey,
            {
                auth: {
                    autoRefreshToken: false,
                    persistSession: false,
                    detectSessionInUrl: false,
                },
            },
        );
    }

    async canActivate(
        context: ExecutionContext,
    ): Promise<boolean> {
        const request =
            context.switchToHttp().getRequest<AuthenticatedRequest>();

        const authorization = request.headers.authorization;
        const match = authorization?.match(/^Bearer\s+(.+)$/i);
        const token = match?.[1];

        if (!token) {
            throw new UnauthorizedException(
                'Authentication token is required',
            );
        }

        const { data, error } =
            await this.supabase.auth.getUser(token);

        if (error || !data.user) {
            throw new UnauthorizedException(
                'Invalid or expired authentication token',
            );
        }

        request.user = {
            id: data.user.id,
            email: data.user.email,
        };

        return true;
    }
}
