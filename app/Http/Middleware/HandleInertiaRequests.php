<?php

namespace App\Http\Middleware;

use App\Models\Offer;
use App\Models\Room;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * @var string
     */
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $notificationCount = 0;
        $chatCount = 0;

        if ($user instanceof User) {
            $notificationCount = Offer::query()
                ->where('status', Offer::STATUS_PENDING)
                ->where(function ($query) use ($user): void {
                    $query->where('client_id', $user->id)
                        ->orWhere('freelancer_id', $user->id);
                })
                ->count();

            $unreadColumn = $user->isClient() ? 'client_unread_count' : 'freelancer_unread_count';
            $ownerColumn = $user->isClient() ? 'client_id' : 'freelancer_id';

            $chatCount = (int) Room::query()
                ->where($ownerColumn, $user->id)
                ->sum($unreadColumn);
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user instanceof User ? $user->toFrontendArray() : null,
            ],
            'unreadCounts' => [
                'notifications' => $notificationCount,
                'chats' => $chatCount,
            ],
            'demoLoginEnabled' => (bool) config('app.demo_login_enabled', false),
        ];
    }
}
