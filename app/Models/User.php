<?php

namespace App\Models;

use App\Models\Concerns\HasUuidV4;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $full_name
 * @property string $preferred_name
 * @property string $role
 * @property string|null $avatar_url
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read FreelancerProfile|null $freelancerProfile
 */
#[Fillable(['full_name', 'preferred_name', 'role', 'avatar_url', 'email', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasUuidV4, Notifiable;

    public const ROLE_CLIENT = 'Klien';

    public const ROLE_FREELANCER = 'Freelancer';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function isClient(): bool
    {
        return $this->role === self::ROLE_CLIENT;
    }

    public function isFreelancer(): bool
    {
        return $this->role === self::ROLE_FREELANCER;
    }

    /**
     * @return HasOne<FreelancerProfile, $this>
     */
    public function freelancerProfile(): HasOne
    {
        return $this->hasOne(FreelancerProfile::class, 'user_id');
    }

    /**
     * @return HasMany<Brief, $this>
     */
    public function briefs(): HasMany
    {
        return $this->hasMany(Brief::class, 'client_id');
    }

    /**
     * @return HasMany<Project, $this>
     */
    public function clientProjects(): HasMany
    {
        return $this->hasMany(Project::class, 'client_id');
    }

    /**
     * @return HasMany<Project, $this>
     */
    public function freelancerProjects(): HasMany
    {
        return $this->hasMany(Project::class, 'freelancer_id');
    }

    /**
     * @return array{id: string, fullName: string, preferredName: string, role: string, avatarUrl: string, email: string}
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'fullName' => $this->full_name,
            'preferredName' => $this->preferred_name,
            'role' => $this->role,
            'avatarUrl' => $this->avatar_url ?? '',
            'email' => $this->email,
        ];
    }
}
