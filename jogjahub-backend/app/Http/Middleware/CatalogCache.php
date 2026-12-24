<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class CatalogCache
{
    private const VERSION = 'catalog:version';

    public static function invalidate(): void
    {
        DB::afterCommit(fn () => Cache::forever(self::VERSION, (string) Str::uuid()));
    }

    public function handle(Request $request, Closure $next): Response
    {
        // Only reuse common, anonymous requests. Search terms and coordinates stay out of shared storage.
        if (!$request->isMethod('GET') || $request->bearerToken() || $request->user()
            || $request->getContent() !== '' || $request->hasCookie(config('session.cookie'))
            || array_diff(array_keys($request->query()), ['page', 'sort', 'per_page'])
            || $request->query('page', '1') !== '1'
            || !in_array($request->query('sort'), [null, 'popular', 'rating'], true)
            || !in_array($request->query('per_page'), [null, '15', '30', '50'], true)) {
            return $next($request);
        }

        $version = Cache::get(self::VERSION);
        $key = 'catalog:'.hash('sha256', $request->fullUrl());
        $entry = Cache::get($key);
        if ($entry && $entry['version'] === $version) {
            return response($entry['json'], 200, ['Content-Type' => 'application/json']);
        }

        $response = $next($request);
        if ($response->isOk() && $response->headers->get('Content-Type') === 'application/json') {
            Cache::put($key, ['version' => $version, 'json' => $response->getContent()], 60);
        }

        return $response;
    }
}
