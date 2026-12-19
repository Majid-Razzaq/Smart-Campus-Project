<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Student rating for a resolved complaint (one per complaint). */
class Feedback extends Model
{
    public $incrementing = false;

    public $timestamps = false;

    protected $table = 'feedback';

    protected $primaryKey = 'complaint_id';

    protected $keyType = 'string';

    protected $fillable = ['complaint_id', 'rating', 'comment_text', 'created_at'];

    protected function casts(): array
    {
        return ['rating' => 'integer', 'created_at' => 'datetime'];
    }
}
