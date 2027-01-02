<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FreelancerProfile;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $isAuthenticated = $request->user() instanceof User;
        $demoEnabled = (bool) config('app.demo_login_enabled', false);

        if (! $isAuthenticated && ! $demoEnabled) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $users = User::query()
            ->orderBy('created_at')
            ->get()
            ->map(function (User $user) use ($isAuthenticated): array {
                $data = $user->toFrontendArray();

                if (! $isAuthenticated) {
                    unset($data['email']);
                }

                return $data;
            })
            ->values();

        return response()->json($users);
    }

    public function freelancers(): JsonResponse
    {
        $freelancers = FreelancerProfile::query()
            ->orderByDesc('rating')
            ->get()
            ->map(fn (FreelancerProfile $profile): array => $profile->toFrontendArray())
            ->values();

        return response()->json($freelancers);
    }
}
