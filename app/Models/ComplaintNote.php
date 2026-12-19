<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Internal admin note on a complaint. */
class ComplaintNote extends Model
{
    public $timestamps = false;

    protected $fillable = ['complaint_id', 'text', 'by_name', 'created_at'];

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }
}
