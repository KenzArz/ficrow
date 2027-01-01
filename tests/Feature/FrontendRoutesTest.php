<?php

use Inertia\Testing\AssertableInertia as Assert;

test('renders inertia pages', function (string $uri, string $component) {
    $this->get($uri)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component($component));
})->with([
    'login' => ['/login', 'login'],
    'dashboard' => ['/dashboard', 'dashboard'],
    'projects' => ['/proyek', 'projects'],
    'project' => [
        '/proyek/d53cca87-6540-45bd-ba67-5473fa47de71',
        'project',
    ],
    'assistant' => ['/asisten', 'assistant'],
    'assistant with brief' => ['/asisten/143bb683-4b0f-4a89-b67d-e52224284ee5', 'assistant'],
    'room' => ['/room/bad7572b-3752-43a2-9f75-653abadcb3c5', 'room'],
    'jobs' => ['/lowongan', 'jobs'],
    'job' => [
        '/lowongan/43c8811b-30fb-472f-8a5c-c00fad2214b6',
        'job',
    ],
]);

test('rejects non-uuid-v4 ids', function (string $uri) {
    $this->get($uri)->assertNotFound();
})->with([
    'project with short id' => ['/proyek/proyek-1'],
    'project with non-v4 uuid' => ['/proyek/d53cca87-6540-1a89-ba67-5473fa47de71'],
    'assistant with short id' => ['/asisten/brief-1'],
    'assistant with non-v4 uuid' => ['/asisten/143bb683-4b0f-1a89-b67d-e52224284ee5'],
    'room with short id' => ['/room/room-1'],
    'room with non-v4 uuid' => ['/room/bad7572b-3752-13a2-9f75-653abadcb3c5'],
    'job with short id' => ['/lowongan/lowongan-1'],
    'job with non-v4 uuid' => [
        '/lowongan/43c8811b-30fb-472f-1a5c-c00fad2214b6',
    ],
]);
