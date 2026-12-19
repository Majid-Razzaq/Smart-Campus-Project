<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ActivityLog extends Model
{
    public $timestamps = false;

    protected $fillable = ['actor', 'action', 'icon', 'tone', 'created_at'];

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public static function record(string $actor, string $action, string $icon, string $tone): void
    {
        static::create([
            'actor' => $actor,
            'action' => $action,
            'icon' => $icon,
            'tone' => $tone,
            'created_at' => now(),
        ]);
    }
}
