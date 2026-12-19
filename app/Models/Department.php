<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

class Department extends Model
{
    /** Business key, e.g. DEP-01 */
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'code', 'name', 'description', 'head', 'email', 'phone', 'location', 'status',
    ];

    public function categories(): HasMany
    {
        return $this->hasMany(Category::class);
    }

    public function complaints(): HasMany
    {
        return $this->hasMany(Complaint::class);
    }

    public static function nextId(): string
    {
        if (DB::connection()->getDriverName() === 'oracle') {
            $n = (int) DB::selectOne('SELECT departments_seq.NEXTVAL AS n FROM dual')->n;
        } else {
            $n = (int) static::query()->selectRaw("MAX(TO_NUMBER(SUBSTR(id, 5))) AS m")->value('m') + 1;
        }

        return 'DEP-'.str_pad((string) $n, 2, '0', STR_PAD_LEFT);
    }
}
