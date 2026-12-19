<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Admin: create or update a student record. */
class StoreStudentRequest extends FormRequest
{
    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $current = $this->route('student');

        return [
            // The edit form resubmits the (unchangeable) ID; it is ignored on update.
            'id' => $creating
                ? ['required', 'string', 'regex:/^[A-Za-z0-9][A-Za-z0-9-]{3,19}$/', 'unique:students,id']
                : ['nullable', 'string'],
            'name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:120', Rule::unique('students', 'email')->ignore($current?->id, 'id')],
            'phone' => ['nullable', 'string', 'max:30'],
            'department' => ['required', 'string', 'max:60'],
            'semester' => ['required', 'integer', 'between:1,8'],
            'status' => ['required', 'in:active,inactive'],
        ];
    }

    public function messages(): array
    {
        return [
            'id.unique' => 'A student with this ID already exists.',
            'email.unique' => 'This email is already used by another student.',
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge(array_filter([
            'id' => $this->id ? strtoupper(trim((string) $this->id)) : null,
            'email' => $this->email ? strtolower(trim((string) $this->email)) : null,
        ]));
    }
}
