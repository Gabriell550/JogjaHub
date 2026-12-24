<?php

namespace App\Providers;

use App\Http\Middleware\CatalogCache;
use App\Models\{Category, Subcategory, TenantProfile, TenantCategory, Service, Booking, Review};
use Illuminate\Foundation\Http\Events\RequestHandled;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        foreach ([Category::class, Subcategory::class, TenantProfile::class, TenantCategory::class,
            Service::class, Booking::class, Review::class] as $model) {
            $model::saved([CatalogCache::class, 'invalidate']);
            $model::deleted([CatalogCache::class, 'invalidate']);
        }
        foreach ([Category::class, Subcategory::class] as $model) {
            $forget = fn () => DB::afterCommit(fn () => Cache::forget('public:categories:v2'));
            $model::saved($forget);
            $model::deleted($forget);
        }

        Event::listen(RequestHandled::class, function (RequestHandled $event) {
            if ($event->request->is('api/*') && !($event->response->isSuccessful()
                && $event->request->is('api/v1/categories', 'api/v1/service-photos/*'))) {
                $event->response->headers->set('Cache-Control', 'private, no-store');
            }
        });
    }
}
