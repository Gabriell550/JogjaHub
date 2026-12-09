<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Support\Facades\Cache;

class CategoryController extends Controller
{
    public function index()
    {
        $categories = Cache::remember('public:categories:v2', 300, function () {
            return Category::with('subcategories')->orderBy('id')->get()->toArray();
        });

        return response()
            ->json([
                'success' => true,
                'data' => $categories,
            ])
            ->header('Cache-Control', 'public, max-age=60');
    }
}
