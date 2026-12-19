<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Admin: review AI recommendation, change status, add updates and notes. */
class UpdateComplaintRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'category' => ['sometimes', 'nullable', 'exists:categories,id'],
            'priority' => ['sometimes', 'nullable', 'in:low,medium,high,critical'],
            'department' => ['sometimes', 'nullable', 'exists:departments,id'],
            'status' => ['sometimes', 'nullable', 'in:submitted,under-review,assigned,in-progress,resolved'],
            'update' => ['sometimes', 'nullable', 'string', 'max:600'],
            'note' => ['sometimes', 'nullable', 'string', 'max:600'],
            'resolution' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }
}
