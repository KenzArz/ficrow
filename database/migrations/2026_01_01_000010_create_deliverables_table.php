<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deliverables', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->constrained('projects')->cascadeOnDelete();
            $table->string('kind', 20)->index();
            $table->string('version', 20)->nullable();
            $table->string('title');
            $table->string('file_name');
            $table->string('disk', 30)->default('local');
            $table->string('file_path')->nullable();
            $table->string('file_url')->nullable();
            $table->string('status', 30)->nullable();
            $table->text('revision_note')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deliverables');
    }
};
