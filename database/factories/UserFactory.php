<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $fullName = fake()->name();
        $first = explode(' ', $fullName)[0];

        return [
            'full_name' => $fullName,
            'preferred_name' => $first !== '' ? $first : $fullName,
            'role' => User::ROLE_CLIENT,
            'avatar_url' => null,
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    public function freelancer(): static
    {
        return $this->state(fn (array $attributes): array => [
            'role' => User::ROLE_FREELANCER,
        ]);
    }

    public function client(): static
    {
        return $this->state(fn (array $attributes): array => [
            'role' => User::ROLE_CLIENT,
        ]);
    }

    public function unverified(): static
    {
        return $this->state(fn (array $attributes): array => [
            'email_verified_at' => null,
        ]);
    }
}
