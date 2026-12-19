<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\DB;

class Complaint extends Model
{
    /** Business key shown to users, e.g. CMP-1241 */
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'title', 'description', 'category', 'student_category', 'priority', 'impact',
        'campus', 'building', 'room', 'student_id', 'status', 'department_id',
        'ai_category', 'ai_priority', 'ai_department_id', 'confidence', 'ai_reviewed',
        'resolution', 'resolved_at', 'attachment',
    ];

    protected function casts(): array
    {
        return [
            'confidence' => 'float',
            'ai_reviewed' => 'boolean',
            'resolved_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function aiDepartment(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'ai_department_id');
    }

    public function events(): HasMany
    {
        return $this->hasMany(ComplaintEvent::class)->orderBy('created_at');
    }

    public function notes(): HasMany
    {
        return $this->hasMany(ComplaintNote::class)->orderBy('created_at');
    }

    public function feedbackEntry(): HasOne
    {
        return $this->hasOne(Feedback::class);
    }

    public static function nextId(): string
    {
        if (DB::connection()->getDriverName() === 'oracle') {
            $n = (int) DB::selectOne('SELECT complaints_seq.NEXTVAL AS n FROM dual')->n;
        } else {
            $n = max(1000, (int) static::query()->selectRaw("MAX(CAST(SUBSTR(id, 5) AS INTEGER)) AS m")->value('m')) + 1;
        }

        return 'CMP-'.$n;
    }

    public function addEvent(string $status, string $note, string $by, ?\DateTimeInterface $at = null): ComplaintEvent
    {
        return $this->events()->create([
            'status' => $status,
            'note' => $note,
            'by_name' => $by,
            'created_at' => $at ?? now(),
        ]);
    }
}
