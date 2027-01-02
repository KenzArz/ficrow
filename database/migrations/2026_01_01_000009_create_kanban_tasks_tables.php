<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kanban_tasks', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->constrained('projects')->cascadeOnDelete();
            $table->foreignUuid('assignee_id')->constrained('users')->cascadeOnDelete();
            $table->string('code', 20);
            $table->string('title', 120);
            $table->text('description')->default('');
            $table->string('status', 20)->default('Backlog')->index();
            $table->string('priority', 20)->default('Sedang');
            $table->date('due_date')->nullable();
            $table->json('labels');
            $table->unsignedInteger('revision_number')->nullable();
            $table->boolean('revision_resolved')->default(false);
            $table->timestamps();

            $table->unique(['project_id', 'code']);
        });

        Schema::create('task_checklist_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('task_id')->constrained('kanban_tasks')->cascadeOnDelete();
            $table->string('text')->default('');
            $table->boolean('done')->default(false);
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('task_links', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('task_id')->constrained('kanban_tasks')->cascadeOnDelete();
            $table->string('title')->default('');
            $table->string('url')->default('');
            $table->timestamps();
        });

        Schema::create('task_attachments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('task_id')->constrained('kanban_tasks')->cascadeOnDelete();
            $table->string('name');
            $table->string('kind', 20);
            $table->unsignedBigInteger('size')->default(0);
            $table->string('disk', 30)->default('local');
            $table->string('path')->nullable();
            $table->string('url')->nullable();
            $table->timestamps();
        });

        Schema::create('task_activities', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('task_id')->constrained('kanban_tasks')->cascadeOnDelete();
            $table->foreignUuid('actor_id')->constrained('users')->cascadeOnDelete();
            $table->string('action');
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_activities');
        Schema::dropIfExists('task_attachments');
        Schema::dropIfExists('task_links');
        Schema::dropIfExists('task_checklist_items');
        Schema::dropIfExists('kanban_tasks');
    }
};
