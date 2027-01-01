<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\FreelancerProfile;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class AuthController extends Controller
{
    public function showLogin(Request $request): InertiaResponse|RedirectResponse
    {
        return Inertia::render('login');
    }

    public function login(Request $request): JsonResponse|RedirectResponse
    {
        $demoEnabled = (bool) config('app.demo_login_enabled', false);

        if ($demoEnabled && $request->filled('user_id')) {
            $validated = $request->validate([
                'user_id' => ['required', 'uuid', 'exists:users,id'],
            ]);

            $user = User::query()->findOrFail((string) $validated['user_id']);
            Auth::login($user, true);
            $request->session()->regenerate();

            if ($request->expectsJson()) {
                return response()->json([
                    'user' => $user->toFrontendArray(),
                ]);
            }

            return redirect()->intended(route('dashboard'));
        }

        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ]);

        if (! Auth::attempt(
            ['email' => $credentials['email'], 'password' => $credentials['password']],
            (bool) ($credentials['remember'] ?? false),
        )) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Email atau kata sandi tidak valid.',
                    'errors' => [
                        'email' => ['Email atau kata sandi tidak valid.'],
                    ],
                ], 422);
            }

            return back()->withErrors([
                'email' => 'Email atau kata sandi tidak valid.',
            ])->onlyInput('email');
        }

        $request->session()->regenerate();

        /** @var User $user */
        $user = $request->user();

        if ($request->expectsJson()) {
            return response()->json([
                'user' => $user->toFrontendArray(),
            ]);
        }

        return redirect()->intended(route('dashboard'));
    }

    public function register(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:120'],
            'preferred_name' => ['nullable', 'string', 'max:60'],
            'role' => ['required', Rule::in([User::ROLE_CLIENT, User::ROLE_FREELANCER])],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'title' => ['nullable', 'string', 'max:120'],
            'price_from' => ['nullable', 'integer', 'min:0'],
            'skills' => ['nullable', 'array'],
            'skills.*' => ['string', 'max:50'],
            'bio' => ['nullable', 'string', 'max:1000'],
        ]);

        $fullName = trim((string) $validated['full_name']);
        $preferredName = trim((string) ($validated['preferred_name'] ?? ''));
        if ($preferredName === '') {
            $preferredName = explode(' ', $fullName)[0] ?: $fullName;
        }

        /** @var User $user */
        $user = DB::transaction(function () use ($validated, $fullName, $preferredName): User {
            $user = User::query()->create([
                'full_name' => $fullName,
                'preferred_name' => $preferredName,
                'role' => (string) $validated['role'],
                'email' => strtolower(trim((string) $validated['email'])),
                'password' => (string) $validated['password'],
                'avatar_url' => null,
            ]);

            if ($user->isFreelancer()) {
                /** @var list<string> $skills */
                $skills = is_array($validated['skills'] ?? null) ? array_values($validated['skills']) : [];

                FreelancerProfile::query()->create([
                    'user_id' => $user->id,
                    'title' => trim((string) ($validated['title'] ?? 'Freelancer')),
                    'price_from' => (int) ($validated['price_from'] ?? 500000),
                    'rating' => 5.0,
                    'review_count' => 0,
                    'project_count' => 0,
                    'skills' => $skills,
                    'bio' => trim((string) ($validated['bio'] ?? 'Freelancer siap membantu kebutuhan proyek Anda.')),
                ]);
            }

            return $user;
        });

        Auth::login($user);
        $request->session()->regenerate();

        if ($request->expectsJson()) {
            return response()->json([
                'user' => $user->toFrontendArray(),
            ], 201);
        }

        return redirect()->route('dashboard');
    }

    public function logout(Request $request): JsonResponse|RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        if ($request->expectsJson()) {
            return response()->json(['ok' => true]);
        }

        return redirect()->route('login');
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return response()->json(['user' => null], 401);
        }

        return response()->json([
            'user' => $user->toFrontendArray(),
        ]);
    }
}
