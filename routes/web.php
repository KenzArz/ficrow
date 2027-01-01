<?php

use Illuminate\Support\Facades\Route;

Route::redirect('/', '/login')->name('home');

$uuidV4Pattern = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}';

Route::inertia('/login', 'login')->name('login');
Route::inertia('/dashboard', 'dashboard')->name('dashboard');
Route::inertia('/proyek', 'projects')->name('projects');
Route::inertia('/proyek/{projectId}', 'project')
    ->where('projectId', $uuidV4Pattern)
    ->name('project');
Route::inertia('/lowongan', 'jobs')->name('jobs');
Route::inertia('/lowongan/{jobId}', 'job')
    ->where('jobId', $uuidV4Pattern)
    ->name('job');
Route::inertia('/asisten/{briefId?}', 'assistant')
    ->where('briefId', $uuidV4Pattern)
    ->name('assistant');
Route::inertia('/room/{roomId}', 'room')
    ->where('roomId', $uuidV4Pattern)
    ->name('room');
