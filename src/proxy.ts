import { NextResponse } from 'next/server'
import { type NextRequest } from 'next/server'
import { updateSession } from './lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  // First, handle Supabase auth session
  const response = await updateSession(request);

  // Then, handle mobile device detection and URL rewriting
  const { pathname } = request.nextUrl;

  // Avoid rewriting static files, api routes, auth routes, and already rewritten mobile routes
  if (
    pathname.includes('.') || 
    pathname.startsWith('/api') || 
    pathname.startsWith('/_next') ||
    pathname.startsWith('/mobile') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/auth')
  ) {
    return response;
  }

  const userAgent = request.headers.get('user-agent') || '';
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);

  if (isMobile) {
    // Rewrite to the mobile directory
    const url = request.nextUrl.clone();
    url.pathname = `/mobile${pathname}`;
    
    // Create a new response that merges the rewrite with any headers set by Supabase
    const rewriteResponse = NextResponse.rewrite(url);
    
    // Copy headers from the Supabase response to the rewrite response
    response.headers.forEach((value, key) => {
        rewriteResponse.headers.set(key, value);
    });

    return rewriteResponse;
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|login|auth|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
