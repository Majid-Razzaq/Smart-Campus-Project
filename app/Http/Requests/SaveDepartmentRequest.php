<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveDepartmentRequest extends FormRequest
{
    public function rules(): array
    {
        $current = $this->route('department');

        return [
            'name' => ['required', 'string', 'max:80', Rule::unique('departments', 'name')->ignore($current?->id, 'id')],
            'code' => ['required', 'string', 'max:10', Rule::unique('departments', 'code')->ignore($current?->id, 'id')],
            'description' => ['nullable', 'string', 'max:400'],
            'categories' => ['array'],
            'categories.*' => ['exists:categories,id'],
            'head' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'location' => ['nullable', 'string', 'max:120'],
            'status' => ['required', 'in:active,inactive'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.unique' => 'Department code :input is already in use.',
            'name.unique' => 'A department with this name already exists.',
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['code' => strtoupper(trim((string) $this->code))]);
    }
}
