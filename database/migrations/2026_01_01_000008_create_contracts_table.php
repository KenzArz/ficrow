<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contracts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('room_id')->unique()->constrained('rooms')->cascadeOnDelete();
            $table->foreignUuid('project_id')->unique()->constrained('projects')->cascadeOnDelete();
            $table->foreignUuid('brief_id')->nullable()->constrained('briefs')->nullOnDelete();
            $table->foreignUuid('client_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('freelancer_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->string('category');
            $table->string('status', 20)->default('menunggu')->index();
            $table->boolean('client_approved')->default(false);
            $table->boolean('freelancer_approved')->default(false);
            $table->unsignedBigInteger('total_amount');
            $table->unsignedInteger('duration_days');
            $table->date('target_date');
            $table->unsignedInteger('max_revisions')->default(2);
            $table->unsignedBigInteger('additional_revision_fee')->default(150000);
            $table->text('other_terms');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contracts');
    }
};
