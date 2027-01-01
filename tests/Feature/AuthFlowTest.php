<?php

use App\Models\FreelancerProfile;
use App\Models\User;

test('registers client and freelancer accounts with uuid v4 ids', function () {
    $response = $this->postJson('/register', [
        'full_name' => 'Budi Santoso',
        'role' => User::ROLE_FREELANCER,
        'email' => 'budi@example.com',
        'password' => 'secret1234',
        'password_confirmation' => 'secret1234',
        'title' => 'Backend Engineer',
        'price_from' => 750000,
        'skills' => ['Laravel', 'PostgreSQL'],
    ]);

    $response->assertCreated()
        ->assertJsonPath('user.fullName', 'Budi Santoso')
        ->assertJsonPath('user.preferredName', 'Budi')
        ->assertJsonPath('user.role', User::ROLE_FREELANCER);

    $userId = (string) $response->json('user.id');
    expect($userId)->toMatch('/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i');
    expect(FreelancerProfile::query()->where('user_id', $userId)->exists())->toBeTrue();
});

test('authenticates with email and password and logs out', function () {
    $user = User::factory()->create([
        'email' => 'klien@example.com',
        'password' => 'password123',
    ]);

    $this->postJson('/login', [
        'email' => 'klien@example.com',
        'password' => 'wrong-password',
    ])->assertUnprocessable();

    $this->postJson('/login', [
        'email' => 'klien@example.com',
        'password' => 'password123',
    ])->assertOk()
        ->assertJsonPath('user.id', $user->id);

    $this->getJson('/api/me')
        ->assertOk()
        ->assertJsonPath('user.email', 'klien@example.com');

    $this->postJson('/logout')->assertOk();

    $this->getJson('/api/me')->assertUnauthorized();
});

test('demo login respects app config flag', function () {
    $user = User::factory()->create();

    config()->set('app.demo_login_enabled', true);
    $this->postJson('/login', ['user_id' => $user->id])
        ->assertOk()
        ->assertJsonPath('user.id', $user->id);

    $this->postJson('/logout')->assertOk();

    config()->set('app.demo_login_enabled', false);
    $this->postJson('/login', ['user_id' => $user->id])
        ->assertUnprocessable();
});
