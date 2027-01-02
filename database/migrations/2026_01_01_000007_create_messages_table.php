<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('messages', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('room_id')->nullable()->constrained('rooms')->cascadeOnDelete();
            $table->foreignUuid('brief_id')->nullable()->constrained('briefs')->cascadeOnDelete();
            $table->string('sender_type', 10);
            $table->foreignUuid('sender_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('content');
            $table->string('image_url')->nullable();
            $table->foreignUuid('candidate_id')->nullable()->constrained('candidates')->nullOnDelete();
            $table->timestamps();

            $table->index(['room_id', 'created_at']);
            $table->index(['brief_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('messages');
    }
};
